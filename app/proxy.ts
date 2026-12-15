import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { serverEnv } from './env/server'
import { routing } from './i18n/routing'
import { createContentSecurityPolicy } from './lib/security/content-security-policy'

const routeByLocale = createMiddleware(routing)

// Next 16 calls this request-bound routing boundary Proxy. It composes locale
// routing with a per-request CSP nonce. Authentication and authorization stay
// in the product API or server-side data layer and are never delegated here.
export default function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = createContentSecurityPolicy(nonce)
  request.headers.set('x-nonce', nonce)
  request.headers.set('Content-Security-Policy', policy)

  // Retired workbench links carried the owner's question in the URL. Redirect
  // before loading the page so subrequests cannot repeat it in the Referer.
  const { pathname, searchParams } = request.nextUrl
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    /^\/(en|zh-CN)\/publish\/(expert|knowledge)\/?$/.test(pathname) &&
    (searchParams.getAll('from').includes('knowbench') ||
      ['title', 'problem', 'gap', 'question', 'task'].some((key) => searchParams.has(key)))
  ) {
    return NextResponse.redirect(new URL(pathname, serverEnv.APP_ORIGIN), {
      status: 303,
      headers: {
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': policy,
      },
    })
  }
  const response = routeByLocale(request)
  response.headers.set('Content-Security-Policy', policy)
  return response
}

// Keep the matcher narrow so static assets and internal Next routes are not
// redirected by locale negotiation.
export const config = {
  matcher: ['/', '/(en|zh-CN)/:path*'],
}
