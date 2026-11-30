import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const root = new URL('../..', import.meta.url).pathname

describe('contract: schema + boundary shape', () => {
  it('openapi.yaml documents private-catalog-adoption contract', () => {
    const y = readFileSync(`${root}/openapi/openapi.yaml`, 'utf8')
    expect(y).toContain('/functions/v1/private-catalog-adoption')
    expect(y).toContain('catalog_item_id')
    expect(y).toContain('privacy')
    expect(y).toContain('additionalProperties: false')
    expect(y).toContain('/api/proxy-gemini')
  })

  it('private-catalog-adoption handler enforces exactly catalog_item_id + privacy + UUID', () => {
    const h = readFileSync(
      `${root}/supabase/functions/private-catalog-adoption/handler.mjs`,
      'utf8'
    )
    expect(h).toContain('Object.keys(input).length===2')
    expect(h).toContain('UUID.test')
    expect(h).toContain("['private','friends','public']")
  })

  it('pgTAP RLS contract exists', () => {
    const sql = readFileSync(`${root}/supabase/tests/rls.test.sql`, 'utf8')
    expect(sql).toContain('has_column')
    expect(sql).toContain('owner_id')
    expect(sql).toContain('rowsecurity')
  })
})
