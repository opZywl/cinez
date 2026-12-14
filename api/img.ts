import sharp from 'sharp'

export const config = { runtime: 'nodejs' }

const ALLOWED = new Set(['image.tmdb.org'])
const SIZES = new Set(['w185', 'w342', 'w500', 'w780', 'w1280', 'original'])

export default async function handler(req: Request) {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 })

  // No Node da Vercel, req.url vem relativo ("/api/img?..."). Precisa de base.
  const url = new URL(req.url, 'http://localhost')
  const srcParam = url.searchParams.get('src')
  const size = url.searchParams.get('size') ?? ''
  const path = (url.searchParams.get('path') ?? '').replace(/[^\w/.-]/g, '')
  const quality = Math.min(100, Math.max(1, Number(url.searchParams.get('q') ?? 100) || 100))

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

  try {
    const upstream = await fetch(source, { headers: { Accept: 'image/*' } })
    if (!upstream.ok) return new Response('Not found', { status: upstream.status })

    const input = Buffer.from(await upstream.arrayBuffer())
    const webp = await sharp(input).webp({ quality, effort: 4 }).toBuffer()

    return new Response(webp, {
      status: 200,
      headers: {
        'content-type': 'image/webp',
        'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch (error) {
    console.error('[api/img]', error)
    // Fallback: redireciona pra JPG original do TMDB se o sharp falhar
    return Response.redirect(source.toString(), 302)
  }
}
