// The Cloudflare Worker in front of the web app (#324). Cloudflare serves the
// built files from dist/ without running this code; only /api/… and /signin-…
// reach it (wrangler.jsonc). It forwards those to the API on Render, so the
// browser sees one site and the API can later use a cookie scripts cannot read.

export interface Env {
  /** The API's own address on Render, from the repository variable VITE_API_BASE_URL. */
  API_ORIGIN: string
  /** Shared with the API (Site:ProxySecret), so the API can trust the caller's address. */
  PROXY_SECRET: string
}

/** The same header names as Site.cs in the API. */
export const CALLER_ADDRESS_HEADER = 'X-Orion-Caller-Address'
export const PROXY_SECRET_HEADER = 'X-Orion-Proxy-Secret'

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    // A redirect from the API, such as the sign-in reply's return to the app
    // with its session cookie, goes to the browser: following it here would
    // lose the cookie and show the wrong page.
    const forwarded = new Request(new URL(url.pathname + url.search, env.API_ORIGIN), new Request(request, { redirect: 'manual' }))
    // Every request now reaches Render from Cloudflare's servers. The caller's
    // own address keeps their own rate limit, and the secret shows the API that
    // it came from here, not from someone choosing their own.
    forwarded.headers.set(CALLER_ADDRESS_HEADER, request.headers.get('CF-Connecting-IP') ?? '')
    forwarded.headers.set(PROXY_SECRET_HEADER, env.PROXY_SECRET)
    return fetch(forwarded)
  },
}
