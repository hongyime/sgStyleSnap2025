import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { PactV4 } from '@pact-foundation/pact'

const pact = new PactV4({
  consumer: 'StyleSnap',
  provider: 'proxy-gemini',
  dir: path.resolve(process.cwd(), 'pacts')
})

describe('contract: StyleSnap -> api/proxy-gemini', () => {
  it('POST /api/proxy-gemini returns the documented suggestions shape', async () => {
    await pact
      .addInteraction()
      .uponReceiving('a suggestion request')
      .withRequest('POST', '/api/proxy-gemini', builder => {
        builder.headers({ 'Content-Type': 'application/json' })
        builder.jsonBody({ type: 'suggestions', items: [] })
      })
      .willRespondWith(200, builder => {
        builder.headers({ 'Content-Type': 'application/json' })
        builder.jsonBody({ suggestions: [] })
      })
      .executeTest(async mockServer => {
        const response = await fetch(`${mockServer.url}/api/proxy-gemini`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'suggestions', items: [] })
        })
        expect(response.status).toBe(200)
        expect(await response.json()).toHaveProperty('suggestions')
      })
  })
})
