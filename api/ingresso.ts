import { CINEMAS } from '../src/data/cinemas.ts'

export const config = { runtime: 'edge' }

const API = 'https://api-content.ingresso.com/v0'
const PARTNER = 'home'
const FORMATS = ['Legendado', 'Dublado', 'Nacional'] as const
const AGES = ['6', '10', '12', '14', '16', '18']

export type Formato = (typeof FORMATS)[number]

export interface FilmeIngresso {
  id: string
  title: string
  overview?: string
  genres: string[]
  duration?: number
  rating?: string
  year?: number
  director?: string
  cast: string[]
  poster?: string
  screen?: string
  trailer?: string
}

export interface SessaoIngresso {
  id: string
  filmId: string
  cinemaId: string
  day: string
  date: string
  time: string
  room: string
  format: Formato
  tags: string[]
  price?: number
  buyUrl?: string
}

export interface Programacao {
  films: FilmeIngresso[]
  sessions: SessaoIngresso[]
}

export interface SessaoDetalhe {
  film: FilmeIngresso
  session: SessaoIngresso
}

interface RawMovie {
  id: string
  title: string
  synopsis?: string
  cast?: string
  director?: string
  duration?: string | number
  contentRating?: string
  releaseYear?: string | number
  genres?: string[]
  images?: { url: string; type: string }[]
  trailers?: { url?: string }[]
  rooms?: { name: string; sessions?: RawSession[] }[]
}

interface RawSession {
  id: string
  time: string
  room?: string
  type?: string[]
  price?: number
  siteURL?: string
  enabled?: boolean
  date?: { localDate?: string }
  realDate?: { localDate?: string }
  theater?: { id?: string | number }
  event?: RawMovie
}

interface RawDay {
  date: string
  movies?: RawMovie[]
}

class Upstream extends Error {
  status: number
  constructor(status: number) {
    super(`Ingresso.com respondeu ${status}`)
    this.status = status
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Upstream(res.status === 404 ? 404 : 502)
  return res.json() as Promise<T>
}

function rating(value = '') {
  if (/livre/i.test(value)) return 'L'
  const age = value.match(/\d+/)?.[0]
  return age && AGES.includes(age) ? age : undefined
}

const people = (value?: string) => value?.split(',').map((s) => s.trim()).filter(Boolean) ?? []
const image = (movie: RawMovie | undefined, type: string) => movie?.images?.find((i) => i.type === type)?.url
const youtube = (movie: RawMovie | undefined) =>
  movie?.trailers?.map((t) => t.url?.match(/(?:v=|embed\/|youtu\.be\/)([\w-]{11})/)?.[1]).find(Boolean)

function toFilm(movie: RawMovie, details: RawMovie = movie): FilmeIngresso {
  return {
    id: `ig-${movie.id}`,
    title: movie.title,
    overview: details.synopsis?.trim() || undefined,
    genres: movie.genres?.length ? movie.genres : details.genres ?? [],
    duration: Number(movie.duration ?? details.duration) || undefined,
    rating: rating(movie.contentRating ?? details.contentRating),
    year: Number(movie.releaseYear ?? details.releaseYear) || undefined,
    director: details.director?.trim() || undefined,
    cast: people(details.cast).slice(0, 4),
    poster: image(movie, 'PosterPortrait') ?? image(details, 'PosterPortrait'),
    screen: image(movie, 'PosterHorizontal') ?? image(details, 'PosterHorizontal'),
    trailer: youtube(movie) ?? youtube(details),
  }
}

function toSession(raw: RawSession, filmId: string, cinemaId: string, room: string, day: string): SessaoIngresso {
  const types = raw.type ?? []
  const start = raw.realDate?.localDate ?? raw.date?.localDate
  return {
    id: `ig-${raw.id}`,
    filmId,
    cinemaId,
    day,
    date: start?.slice(0, 10) ?? day,
    time: raw.time,
    room: room || raw.room || '',
    format: FORMATS.find((f) => types.includes(f)) ?? 'Legendado',
    tags: types.filter((t) => t !== 'Normal' && !FORMATS.some((f) => f === t)).map((t) => (t === 'Vip' ? 'VIP' : t)),
    price: raw.price && raw.price > 0 ? Math.round(raw.price * 100) / 100 : undefined,
    buyUrl: raw.siteURL || undefined,
  }
}

async function programacao(cinemaId: string): Promise<Programacao> {
  const cinema = CINEMAS.find((c) => c.id === cinemaId)
  if (!cinema) throw new Upstream(404)
  const [days, events] = await Promise.all([
    get<RawDay[]>(`/sessions/city/${cinema.cityId}/theater/${cinema.id}/partnership/${PARTNER}`),
    get<RawMovie[] | { items?: RawMovie[] }>(`/events/city/${cinema.cityId}/partnership/${PARTNER}`).catch(() => []),
  ])
  const details = new Map((Array.isArray(events) ? events : events.items ?? []).map((e) => [e.id, e]))
  const films = new Map<string, FilmeIngresso>()
  const shows = new Map<string, number>()
  const sessions: SessaoIngresso[] = []
  for (const day of days) {
    for (const movie of day.movies ?? []) {
      const film = films.get(movie.id) ?? toFilm(movie, details.get(movie.id))
      films.set(movie.id, film)
      for (const room of movie.rooms ?? []) {
        for (const raw of room.sessions ?? []) {
          if (raw.enabled === false) continue
          sessions.push(toSession(raw, film.id, cinema.id, room.name, day.date))
          shows.set(film.id, (shows.get(film.id) ?? 0) + 1)
        }
      }
    }
  }
  sessions.sort((a, b) => a.day.localeCompare(b.day) || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const ranked = [...films.values()].sort((a, b) => (shows.get(b.id) ?? 0) - (shows.get(a.id) ?? 0))
  return { films: ranked, sessions }
}

async function sessao(id: string): Promise<SessaoDetalhe> {
  const raw = await get<RawSession>(`/sessions/${id}/partnership/${PARTNER}`)
  const cinema = CINEMAS.find((c) => c.id === String(raw.theater?.id))
  if (!cinema || !raw.event) throw new Upstream(404)
  const film = toFilm(raw.event)
  const day = raw.date?.localDate?.slice(0, 10) ?? ''
  return { film, session: toSession(raw, film.id, cinema.id, raw.room ?? '', day) }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': status === 200 ? 'public, s-maxage=300, stale-while-revalidate=1800' : 'no-store',
    },
  })

export default async function handler(req: Request) {
  if (req.method !== 'GET') return json({ error: 'Método não permitido' }, 405)
  const url = new URL(req.url)
  const path = url.searchParams.get('__path') ?? url.pathname.replace(/^.*?\/api\/ingresso\/?/, '')
  const [kind, id = ''] = path.split('/')
  if (!/^\d{1,12}$/.test(id)) return json({ error: 'Não encontrado' }, 404)
  try {
    if (kind === 'programacao') return json(await programacao(id))
    if (kind === 'sessao') return json(await sessao(id))
    return json({ error: 'Não encontrado' }, 404)
  } catch (error) {
    const status = error instanceof Upstream ? error.status : 502
    return json({ error: status === 404 ? 'Não encontrado' : 'Programação indisponível no momento' }, status)
  }
}
