/** Base do Vite (`/` na Vercel, `/cinez/` no GitHub Pages). Sempre termina com `/`. */
export const BASE_URL = import.meta.env.BASE_URL

/** Basename do React Router (sem barra final). */
export const ROUTER_BASENAME = BASE_URL.replace(/\/$/, '') || undefined

/** Vercel tem proxy/Edge; Pages é estático. */
export const HAS_IMAGE_PROXY = BASE_URL === '/'

/** Na Vercel o proxy `/tmdb-img` evita CORS no WebGL; no Pages usamos a URL absoluta. */
export function mediaUrl(url: string) {
  if (HAS_IMAGE_PROXY && url.startsWith('https://image.tmdb.org')) {
    return url.replace('https://image.tmdb.org', '/tmdb-img')
  }
  return url
}

export function apiUrl(path: string, query: string) {
  return `${BASE_URL}api/tmdb${path}?${query}`
}

/**
 * Na Vercel: WebP q=100 via `/api/img`.
 * No GitHub Pages: URL direta do TMDB (sem função serverless).
 */
export function webpUrl(url: string | undefined, quality = 100) {
  if (!url) return undefined
  const absolute = url.startsWith('http') ? url : `https://image.tmdb.org${url}`
  if (!absolute.includes('image.tmdb.org')) return url
  if (!HAS_IMAGE_PROXY) return absolute
  return `${BASE_URL}api/img?src=${encodeURIComponent(absolute)}&q=${quality}`
}
