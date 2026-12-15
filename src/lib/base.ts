export const BASE_URL = import.meta.env.BASE_URL

export const ROUTER_BASENAME = BASE_URL.replace(/\/$/, '') || undefined

export const HAS_IMAGE_PROXY = BASE_URL === '/'

export const HAS_API = HAS_IMAGE_PROXY

const IMAGE_PROXIES = [
  ['https://image.tmdb.org', '/tmdb-img'],
  ['https://ingresso-a.akamaihd.net', '/ingresso-img'],
]

export function mediaUrl(url: string) {
  if (!HAS_IMAGE_PROXY) return url
  const proxy = IMAGE_PROXIES.find(([origin]) => url.startsWith(origin))
  return proxy ? url.replace(proxy[0], proxy[1]) : url
}

export function apiUrl(path: string, query: string) {
  return `${BASE_URL}api/tmdb${path}?${query}`
}

export function webpUrl(url: string | undefined, _quality = 100) {
  if (!url) return undefined
  const absolute = url.startsWith('http') ? url : `https://image.tmdb.org${url}`
  if (!absolute.includes('image.tmdb.org')) return url
  return mediaUrl(absolute)
}
