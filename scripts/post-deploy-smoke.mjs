#!/usr/bin/env node
const base = (process.env.DEPLOY_URL || process.env.VERCEL_URL || '').replace(/\/$/, '')
if (!base) {
  console.error('DEPLOY_URL or VERCEL_URL required')
  process.exit(1)
}
const url = base.startsWith('http') ? base : `https://${base}`

async function check(name, path, ok) {
  const res = await fetch(`${url}${path}`, { redirect: 'follow' })
  const text = await res.text()
  if (!res.ok || !ok(res, text)) {
    console.error(`FAIL ${name} ${res.status}`)
    process.exit(1)
  }
  console.log(`ok ${name} ${res.status}`)
}

await check(
  'spa',
  '/',
  (_r, t) => t.includes('id="app"') || t.toLowerCase().includes('<!doctype html')
)
await check('ping-supabase', '/api/ping-supabase', (r, t) => {
  try {
    return !!JSON.parse(t)
  } catch {
    return r.ok
  }
})
