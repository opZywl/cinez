/** Base do Vite (`/` na Vercel, `/cinez/` no GitHub Pages). Sempre termina com `/`. */
export const BASE_URL = import.meta.env.BASE_URL

/** Basename do React Router (sem barra final). */
export const ROUTER_BASENAME = BASE_URL.replace(/\/$/, '') || undefined

/** Na Vercel o proxy `/tmdb-img` evita CORS; no Pages usamos a URL absoluta do TMDB. */
export function mediaUrl(url: string) {
  if (BASE_URL === '/' && url.startsWith('https://image.tmdb.org')) {
    return url.replace('https://image.tmdb.org', '/tmdb-img')
  }
  return url
}

export function apiUrl(path: string, query: string) {
  return `${BASE_URL}api/tmdb${path}?${query}`
}
