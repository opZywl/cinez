import type { Film } from '../data/catalog'
import { formatDuration } from './format'

const isOld = (year?: number) => !!year && year < new Date().getFullYear() - 1

export function filmFacts(film: Film, genres = 2) {
  return [film.genres.slice(0, genres).join(', '), film.duration ? formatDuration(film.duration) : '', isOld(film.year) ? String(film.year) : ''].filter(Boolean)
}
