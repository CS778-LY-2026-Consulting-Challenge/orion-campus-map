import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { CALLER_ADDRESS_HEADER, PROXY_SECRET_HEADER } from './index.ts'

const env = { API_ORIGIN: 'https://api.example', PROXY_SECRET: 'worker-secret' }

/** Sends a request through the Worker and returns what reached the API. */
async function forward(request: Request): Promise<Request> {
  const api = vi.fn<(request: Request) => Promise<Response>>(async () => new Response('{}', { status: 201 }))
  vi.stubGlobal('fetch', api)
  const response = await worker.fetch(request, env)
  expect(response.status).toBe(201)
  return api.mock.calls[0][0]
}

describe('the Worker in front of the web app', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('forwards an API request to the API on Render, with its path, method, headers and body', async () => {
    const reached = await forward(new Request('https://site.example/api/facilities?types=water', {
      method: 'POST',
      headers: { Origin: 'https://site.example', 'Content-Type': 'application/json' },
      body: '{"name":"Water"}',
    }))

    expect(reached.url).toBe('https://api.example/api/facilities?types=water')
    expect(reached.method).toBe('POST')
    expect(reached.headers.get('Origin')).toBe('https://site.example')
    expect(await reached.text()).toBe('{"name":"Water"}')
  })

  it('sends the caller\'s own address with the shared secret', async () => {
    const reached = await forward(new Request('https://site.example/signin-google?code=1', {
      headers: { 'CF-Connecting-IP': '203.0.113.7' },
    }))

    expect(reached.url).toBe('https://api.example/signin-google?code=1')
    expect(reached.headers.get(CALLER_ADDRESS_HEADER)).toBe('203.0.113.7')
    expect(reached.headers.get(PROXY_SECRET_HEADER)).toBe('worker-secret')
  })

  it("passes the sign-in reply's redirect and session cookie to the browser instead of following it", async () => {
    const api = vi.fn<(request: Request) => Promise<Response>>(async () => new Response(null, {
      status: 302,
      headers: { Location: '/?from=me', 'Set-Cookie': '__Host-orion-session=token; path=/; secure; samesite=lax; httponly' },
    }))
    vi.stubGlobal('fetch', api)

    const response = await worker.fetch(new Request('https://site.example/signin-google?code=1&state=2'), env)

    expect(api).toHaveBeenCalledTimes(1)
    expect(api.mock.calls[0][0].redirect).toBe('manual')
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/?from=me')
    expect(response.headers.get('Set-Cookie')).toContain('__Host-orion-session=token')
  })

  it('replaces an address or secret the caller sent themselves', async () => {
    const reached = await forward(new Request('https://site.example/api/updates', {
      headers: { 'CF-Connecting-IP': '203.0.113.7', [CALLER_ADDRESS_HEADER]: '198.51.100.1', [PROXY_SECRET_HEADER]: 'guess' },
    }))

    expect(reached.headers.get(CALLER_ADDRESS_HEADER)).toBe('203.0.113.7')
    expect(reached.headers.get(PROXY_SECRET_HEADER)).toBe('worker-secret')
  })
})
