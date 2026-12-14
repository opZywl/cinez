export const config = { runtime: 'edge' }

const ALLOWED = new Set(['image.tmdb.org'])
const SIZES = new Set(['w185', 'w342', 'w500', 'w780', 'w1280', 'original'])

/** Proxy leve: redireciona pro CDN do TMDB (sem sharp — evita 504 na Vercel). */
export default async function handler(req: Request) {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 })

  const url = new URL(req.url)
  const srcParam = url.searchParams.get('src')
  const size = url.searchParams.get('size') ?? ''
  const path = (url.searchParams.get('path') ?? '').replace(/[^\w/.-]/g, '')

  let source: URL
  try {
    if (srcParam) {
      source = new URL(srcParam)
    } else if (SIZES.has(size) && path.startsWith('/')) {
      source = new URL(`https://image.tmdb.org/t/p/${size}${path}`)
    } else {
      return new Response('Bad request', { status: 400 })
    }
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  if (!ALLOWED.has(source.hostname) || !source.pathname.startsWith('/t/p/')) {
    return new Response('Forbidden', { status: 403 })
  }

  return Response.redirect(source.toString(), 302)
}
