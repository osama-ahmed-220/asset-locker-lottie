import { expect, test } from '@playwright/test'
import { DEMO_EMAIL, DEMO_PASSWORD } from './helpers'

const API = 'http://localhost:3001'
const GQL = 'http://localhost:3002/graphql'

const randomHash = () =>
  Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')

const assetPayload = () => ({
  name: `api-${Date.now()}.json`,
  fileFormat: 'json' as const,
  width: 128,
  height: 96,
  frameRate: 30,
  durationSeconds: 1.5,
  layerCount: 2,
  byteSize: 640,
  contentHash: randomHash(),
  rawJson: { v: '5.7.1', w: 128, h: 96 },
})

// Sign in against the web app; the session cookie is shared with api + graphql.
async function authedCookie(
  request: import('@playwright/test').APIRequestContext,
  baseURL?: string,
) {
  const res = await request.post(`${baseURL}/api/auth/sign-in/email`, {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  })
  expect(res.ok()).toBeTruthy()
}

test.describe('REST /api/v1/assets (standalone Hono service consuming core)', () => {
  test('rejects unauthenticated requests with 401', async ({ request }) => {
    expect((await request.get(`${API}/api/v1/assets`)).status()).toBe(401)
  })

  test('publishes an OpenAPI 3.1 spec and Scalar docs', async ({ request }) => {
    const spec = await request.get(`${API}/api/v1/openapi.json`)
    expect(spec.status()).toBe(200)
    expect((await spec.json()).openapi).toBe('3.1.0')
    expect((await request.get(`${API}/api/v1/docs`)).status()).toBe(200)
  })

  test('lists and creates assets when authed', async ({ request, baseURL }) => {
    await authedCookie(request, baseURL)

    const list = await request.get(`${API}/api/v1/assets`)
    expect(list.status()).toBe(200)
    expect(await list.json()).toHaveProperty('items')

    const created = await request.post(`${API}/api/v1/assets`, { data: assetPayload() })
    expect(created.status()).toBe(201)
    expect(await created.json()).toHaveProperty('id')
  })
})

test.describe('GraphQL (Yoga + Pothos consuming core)', () => {
  const query = '{ assets(limit: 5) { items { id name } nextCursor } }'

  test('rejects unauthenticated queries with UNAUTHENTICATED', async ({ request }) => {
    const res = await request.post(GQL, { data: { query } })
    const body = await res.json()
    expect(JSON.stringify(body.errors ?? {})).toContain('UNAUTHENTICATED')
  })

  test('returns the user assets when authed with the shared cookie', async ({
    request,
    baseURL,
  }) => {
    await authedCookie(request, baseURL)
    const res = await request.post(GQL, { data: { query } })
    const body = await res.json()
    expect(body.errors).toBeFalsy()
    expect(body.data.assets).toHaveProperty('items')
  })
})
