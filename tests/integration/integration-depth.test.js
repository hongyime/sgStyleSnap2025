import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const manifest = 'a'.repeat(64)
const bucket = 'stylesnap-media-archive'
const uuid = value => `00000000-0000-4000-8000-${String(value).padStart(12, '0')}`
const owner = uuid(1)
const friend = uuid(2)
const outsider = uuid(3)
const assets = [
  ['private', owner, 'private', 101],
  ['friends', owner, 'friends', 102],
  ['public', owner, 'public', 103]
].map(([label, ownerId, privacy, id]) => {
  const sha = id.toString(16).padStart(64, '0')
  return {
    label,
    id: uuid(id),
    owner: ownerId,
    privacy,
    url: `https://fixtures.example.invalid/${label}.png`,
    sha,
    path: `sha256/${sha.slice(0, 2)}/${sha}`
  }
})
let db

beforeAll(async () => {
  db = new PGlite()
  await db.exec(
    await readFile(
      new URL('../maintenance/fixtures/stylesnap-media-access.sql', import.meta.url),
      'utf8'
    )
  )
  await db.exec(
    await readFile(
      new URL(
        '../../supabase/migrations/20260914134525_private_media_delivery.sql',
        import.meta.url
      ),
      'utf8'
    )
  )
})
afterAll(async () => {
  await db?.close()
})
beforeEach(async () => {
  await db.exec(`RESET ROLE;
    UPDATE public.stylesnap_media_delivery_control SET reads_enabled=false, manifest_sha=NULL;
    TRUNCATE public.stylesnap_media_bindings, storage.objects, storage.buckets,
      public.clothes, public.friends, public.users;`)
  await db.query('INSERT INTO storage.buckets VALUES ($1,false)', [bucket])
  await db.query('INSERT INTO public.users(id) VALUES ($1),($2),($3)', [owner, friend, outsider])
  await db.query(`INSERT INTO public.friends VALUES ($1,$2,$3,'accepted')`, [
    uuid(10),
    owner,
    friend
  ])
  for (const asset of assets) {
    await db.query(
      'INSERT INTO public.clothes(id,owner_id,privacy,image_url) VALUES ($1,$2,$3,$4)',
      [asset.id, asset.owner, asset.privacy, asset.url]
    )
    await db.query(
      `INSERT INTO public.stylesnap_media_bindings
        (source_table,source_id,source_column,source_url,manifest_sha,content_sha256,object_path,content_bytes,mime_type)
        VALUES ('clothes',$1,'image_url',$2,$3,$4,$5,32,'image/png')`,
      [asset.id, asset.url, manifest, asset.sha, asset.path]
    )
    await db.query('INSERT INTO storage.objects VALUES ($1,$2)', [bucket, asset.path])
  }
  await db.query('UPDATE public.stylesnap_media_delivery_control SET manifest_sha=$1', [manifest])
})

async function enable() {
  await db.exec(
    'RESET ROLE; UPDATE public.stylesnap_media_delivery_control SET reads_enabled=true;'
  )
}
async function reader(user, operation = 'object.get_authenticated') {
  await db.exec(`RESET ROLE; SET ROLE ${user ? 'authenticated' : 'anon'};`)
  await db.query(
    `SELECT set_config('request.jwt.claim.sub',$1,false), set_config('storage.operation',$2,false)`,
    [user || '', operation]
  )
}
async function visible(table = 'storage.objects') {
  const column = table === 'storage.objects' ? 'name' : 'object_path'
  const { rows } = await db.query(`SELECT ${column} AS path FROM ${table}`)
  return rows.map(row => assets.find(asset => asset.path === row.path)?.label ?? row.path).sort()
}

describe('integration depth: real PostgreSQL + RLS + Storage', () => {
  it('default-disabled delivery exposes neither bindings nor objects', async () => {
    for (const user of [owner, friend, outsider, null]) {
      await reader(user)
      expect(await visible('public.stylesnap_media_bindings')).toEqual([])
      expect(await visible()).toEqual([])
    }
  })

  it('source-row RLS decides what each reader may see', async () => {
    await enable()
    await reader(owner)
    expect(await visible()).toEqual(['friends', 'private', 'public'])
    await reader(friend)
    expect(await visible()).toEqual(['friends', 'public'])
    await reader(outsider)
    expect(await visible()).toEqual(['public'])
    await reader(null)
    expect(await visible()).toEqual(['public'])
  })

  it('revoked friendship and changed source URLs invalidate access on next read', async () => {
    await enable()
    await db.exec(`UPDATE public.friends SET status='rejected';`)
    await reader(friend)
    expect(await visible()).toEqual(['public'])
    await db.exec('RESET ROLE;')
    await db.query('UPDATE public.clothes SET image_url=$1;', [
      'https://fixtures.example.invalid/replacement.png'
    ])
    await reader(owner)
    expect(await visible()).toEqual([])
  })

  it('only permitted storage operations can use download access', async () => {
    await enable()
    for (const operation of ['', 'object.list', 'object.sign', 'object.upload', 'object.delete']) {
      await reader(owner, operation)
      expect(await visible()).toEqual([])
    }
    await reader(owner, 'storage.object.get_authenticated_info')
    expect(await visible()).toEqual(['friends', 'private', 'public'])
  })

  it('a different active manifest cannot expose earlier bindings', async () => {
    await enable()
    await db.query('UPDATE public.stylesnap_media_delivery_control SET manifest_sha=$1', [
      'b'.repeat(64)
    ])
    await reader(owner)
    expect(await visible()).toEqual([])
  })

  it('clients cannot write bindings or enable delivery', async () => {
    for (const user of [owner, null]) {
      await reader(user)
      await expect(
        db.exec('UPDATE public.stylesnap_media_delivery_control SET reads_enabled=true;')
      ).rejects.toThrow()
      await expect(db.exec('DELETE FROM public.stylesnap_media_bindings;')).rejects.toThrow()
    }
  })
})
