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
 * URLs de imagem do TMDB.
 * Na Vercel usa o rewrite `/tmdb-img` (CDN direto — sem sharp/serverless).
 * No GitHub Pages: URL absoluta do TMDB.
 * O proxy `/api/img` (sharp→WebP) estoura 504 na Vercel e não pode ser usado em produção.
 */
export function webpUrl(url: string | undefined, _quality = 100) {
  if (!url) return undefined
  const absolute = url.startsWith('http') ? url : `https://image.tmdb.org${url}`
  if (!absolute.includes('image.tmdb.org')) return url
  return mediaUrl(absolute)
}
