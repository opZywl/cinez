/** Base do Vite (`/` na Vercel, `/cinez/` no GitHub Pages). Sempre termina com `/`. */
export const BASE_URL = import.meta.env.BASE_URL

/** Basename do React Router (sem barra final). */
export const ROUTER_BASENAME = BASE_URL.replace(/\/$/, '') || undefined

/** Vercel tem proxy/Edge; Pages é estático. */
export const HAS_IMAGE_PROXY = BASE_URL === '/'

export const HAS_API = HAS_IMAGE_PROXY

const IMAGE_PROXIES = [
  ['https://image.tmdb.org', '/tmdb-img'],
  ['https://ingresso-a.akamaihd.net', '/ingresso-img'],
]

/** Na Vercel o proxy `/tmdb-img` evita CORS no WebGL; no Pages usamos a URL absoluta. */
export function mediaUrl(url: string) {
  if (!HAS_IMAGE_PROXY) return url
  const proxy = IMAGE_PROXIES.find(([origin]) => url.startsWith(origin))
  return proxy ? url.replace(proxy[0], proxy[1]) : url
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
