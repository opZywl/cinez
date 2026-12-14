import { CINEMAS } from '../src/data/cinemas.ts'

export const config = { runtime: 'edge' }

const API = 'https://api-content.ingresso.com/v0'
const SALES = 'https://api.ingresso.com/v1'
const PARTNER = 'home'
const TIMEOUT = 9000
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

export type TipoAssento = 'comum' | 'casal' | 'cadeirante' | 'acompanhante' | 'obeso' | 'mobilidade' | 'vip' | 'movimento' | 'duplo'
export type StatusAssento = 'livre' | 'ocupado' | 'bloqueado'

export interface AssentoIngresso {
  id: string
  row: string
  number: string
  line: number
  col: number
  type: TipoAssento
  status: StatusAssento
  pair?: 'start' | 'end'
  note?: string
}

export interface MapaAssentos {
  sessionId: string
  cinemaId: string
  sectionId: string
  lines: number
  cols: number
  rows: { label: string; line: number }[]
  seats: AssentoIngresso[]
  maxTickets: number
  seatSelection: boolean
  updatedAt: string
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
  time?: string | null
  room?: string
  type?: string[]
  price?: number
  siteURL?: string
  enabled?: boolean
  date?: { localDate?: string; hour?: string }
  realDate?: { localDate?: string; hour?: string }
  theater?: { id?: string | number }
  event?: RawMovie
}

interface RawDay {
  date: string
  movies?: RawMovie[]
}

interface RawSalesSession {
  id: string
  theatre?: { id?: string | number }
  hasSeatSelection?: boolean
  maxTickets?: number
  sections?: { id: string | number; hasSeatSelection?: boolean }[]
}

interface RawSeat {
  id: string | number
  line: number
  column: number
  label?: string
  type?: string
  status?: string
  typeDescription?: string
  physicalName?: string
}

interface RawPoint {
  line: number
  column: number
}

interface RawSeatMap {
  lines?: { line: number; seats?: RawSeat[] }[]
  labels?: { label: string; line: number; column: number }[]
  stage?: { upperLeft?: RawPoint; lowerRight?: RawPoint }
}

class Upstream extends Error {
  status: number
  upstreamStatus: number
  constructor(status: number) {
    super(`Ingresso.com respondeu ${status}`)
    this.upstreamStatus = status
    this.status = status === 404 ? 404 : 502
  }
}

class ContractError extends Error {}

async function request<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Upstream(res.status)
  return res.json() as Promise<T>
}

const get = <T>(path: string) => request<T>(`${API}${path}`)
const sales = <T>(path: string) => request<T>(`${SALES}${path}`)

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
  const time = raw.time || raw.realDate?.hour || raw.date?.hour || start?.slice(11, 16)
  if (!time || !/^([01]\d|2[0-3]):[0-5]\d/.test(time)) throw new ContractError('session.time')
  return {
    id: `ig-${raw.id}`,
    filmId,
    cinemaId,
    day,
    date: start?.slice(0, 10) ?? day,
    time: time.slice(0, 5),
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

const SEAT_STATUS: Record<string, StatusAssento> = {
  Available: 'livre',
  Occupied: 'ocupado',
  Reserved: 'ocupado',
  Pending: 'ocupado',
  Blocked: 'bloqueado',
  PhysicalDistance: 'bloqueado',
}

const SEAT_TYPE: Record<string, TipoAssento> = {
  None: 'comum',
  Regular: 'comum',
  Normal: 'comum',
  Couple: 'casal',
  CoupleLeft: 'casal',
  CoupleRight: 'casal',
  Disability: 'cadeirante',
  Companion: 'acompanhante',
  Obese: 'obeso',
  ReducedMobility: 'mobilidade',
  Vip: 'vip',
  MotionSimulator: 'movimento',
  DuoSofa: 'duplo',
  LuxuryDuoSofa: 'duplo',
  PrivateLuxuryDuoSofa: 'duplo',
  PrivateDuoArmchair: 'duplo',
  PrivateDuoArmchairLeft: 'duplo',
  PrivateDuoArmchairRight: 'duplo',
  Family: 'duplo',
  Puff: 'duplo',
  Sofa: 'duplo',
  TotalRelaxArmchair: 'duplo',
  VipClosingChair: 'duplo',
}

function seatName(raw: RawSeat) {
  const label = (raw.label ?? '').trim().replace(/\s+/g, ' ')
  const physical = raw.physicalName?.trim()
  if (physical && label.toUpperCase().startsWith(physical.toUpperCase()) && label.length > physical.length) {
    return { row: physical, number: label.slice(physical.length).trim() }
  }
  const spaced = label.match(/^(.+) (\S+)$/)
  if (spaced) return { row: spaced[1], number: spaced[2] }
  const joined = label.match(/^([A-Za-z]+)(\d+)$/)
  if (joined) return { row: joined[1], number: joined[2] }
  return { row: physical ?? '', number: label || String(raw.id) }
}

const seatId = (row: string, number: string) => (!row ? number : /\d$/.test(row) ? `${row}-${number}` : `${row}${number}`)
const sideOf = (type = '') => (type.endsWith('Left') ? 'left' : type.endsWith('Right') ? 'right' : undefined)

export function toSeatMap(raw: RawSeatMap, sessionId?: string) {
  if (!Array.isArray(raw?.lines)) throw new ContractError('lines')
  const list = raw.lines.flatMap((l) => l.seats ?? [])
  if (!list.length) throw new ContractError('seats')
  for (const s of list) {
    if (!Number.isInteger(s.line) || !Number.isInteger(s.column) || !s.label?.trim() || !s.status) {
      throw new ContractError('seat')
    }
  }
  if (list.some((s) => !Object.hasOwn(SEAT_STATUS, s.status ?? ''))) {
    console.error(JSON.stringify({ event: 'ingresso.unknown_status', sessionId, action: 'blocked' }))
  }
  if (list.some((s) => !Object.hasOwn(SEAT_TYPE, s.type ?? ''))) {
    console.warn(JSON.stringify({ event: 'ingresso.unknown_type', sessionId }))
  }
  const lines = list.map((s) => s.line)
  const columns = list.map((s) => s.column)
  const [top, bottom] = [Math.min(...lines), Math.max(...lines)]
  const [left, right] = [Math.min(...columns), Math.max(...columns)]
  if (right - left > 500 || bottom - top > 500) throw new ContractError('dimensions')
  const stage = raw.stage?.upperLeft?.line ?? raw.stage?.lowerRight?.line
  const flip = stage === undefined || stage > (top + bottom) / 2
  const lineOf = (l: number) => (flip ? bottom - l : l - top)
  const colOf = (c: number) => (flip ? right - c : c - left)
  const used = new Map<string, number>()
  const sides = new Map<string, string>()
  const seats: AssentoIngresso[] = list.map((s) => {
    const { row, number } = seatName(s)
    const base = seatId(row, number)
    const n = used.get(base) ?? 0
    used.set(base, n + 1)
    const type = s.type && Object.hasOwn(SEAT_TYPE, s.type) ? SEAT_TYPE[s.type] : 'comum'
    const id = n ? `${base}~${n + 1}` : base
    const side = sideOf(s.type)
    if (side) sides.set(id, side)
    return {
      id,
      row,
      number,
      line: lineOf(s.line),
      col: colOf(s.column),
      type,
      status: s.status && Object.hasOwn(SEAT_STATUS, s.status) ? SEAT_STATUS[s.status] : 'bloqueado',
      note: type === 'comum' ? undefined : s.typeDescription?.trim() || undefined,
    }
  })
  seats.sort((a, b) => a.line - b.line || a.col - b.col)
  const at = new Map(seats.map((s) => [`${s.line}:${s.col}`, s]))
  for (const s of seats) {
    const next = at.get(`${s.line}:${s.col + 1}`)
    if (!next || s.pair || next.pair || s.type !== next.type) continue
    if (sides.get(s.id) !== (flip ? 'right' : 'left') || sides.get(next.id) !== (flip ? 'left' : 'right')) continue
    s.pair = 'start'
    next.pair = 'end'
  }
  const filled = new Set(seats.map((s) => s.line))
  const rows = new Map<number, string>()
  for (const l of raw.labels ?? []) {
    const line = lineOf(l.line)
    if (!filled.has(line) || !l.label?.trim()) continue
    if (!rows.has(line)) rows.set(line, l.label.trim())
  }
  for (const s of seats) if (!rows.has(s.line) && s.row) rows.set(s.line, s.row)
  return {
    lines: bottom - top + 1,
    cols: right - left + 1,
    rows: [...rows].map(([line, label]) => ({ label, line })).sort((a, b) => a.line - b.line),
    seats,
  }
}

const infoCache = new Map<string, { at: number; info: RawSalesSession }>()

async function salesSession(id: string) {
  const hit = infoCache.get(id)
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.info
  const info = await sales<RawSalesSession>(`/sessions/${id}`)
  if (!info?.theatre?.id || (info.hasSeatSelection !== false && (!info.sections?.length || info.sections.some((s) => s.id == null)))) {
    throw new ContractError('session')
  }
  if (infoCache.size > 500) infoCache.clear()
  infoCache.set(id, { at: Date.now(), info })
  return info
}

async function assentos(id: string): Promise<MapaAssentos> {
  const info = await salesSession(id)
  const cinema = CINEMAS.find((c) => c.id === String(info.theatre?.id))
  if (!cinema) throw new Upstream(404)
  const section = info.sections?.find((s) => s.hasSeatSelection !== false) ?? info.sections?.[0]
  const seatSelection = !!section && info.hasSeatSelection !== false && section.hasSeatSelection !== false
  const base = {
    sessionId: `ig-${id}`,
    cinemaId: cinema.id,
    sectionId: section ? String(section.id) : '',
    maxTickets: Math.max(1, Math.min(10, Number(info.maxTickets) || 8)),
  }
  if (!section || !seatSelection) return { ...base, updatedAt: new Date().toISOString(), lines: 0, cols: 0, rows: [], seats: [], seatSelection: false }
  const map = await sales<RawSeatMap>(`/sessions/${id}/sections/${section.id}/seats`)
  const layout = toSeatMap(map, id)
  return { ...base, ...layout, updatedAt: new Date().toISOString(), seatSelection: true }
}

const CACHE = 'public, s-maxage=300, stale-while-revalidate=1800'

const json = (body: unknown, status = 200, cache = CACHE) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': status === 200 ? cache : 'no-store',
    },
  })

export default async function handler(req: Request) {
  if (req.method !== 'GET') return json({ error: 'Método não permitido' }, 405)
  const url = new URL(req.url)
  const path = url.searchParams.get('__path') ?? url.pathname.replace(/^.*?\/api\/ingresso\/?/, '')
  const [kind, id = ''] = path.split('/')
  if (!/^\d{1,12}$/.test(id)) return json({ error: 'Não encontrado' }, 404)
  const seats = kind === 'assentos' || kind === 'conferencia'
  try {
    if (kind === 'programacao') return json(await programacao(id))
    if (kind === 'sessao') return json(await sessao(id))
    if (kind === 'assentos') return json(await assentos(id), 200, 'public, max-age=0, s-maxage=8, must-revalidate')
    if (kind === 'conferencia') return json(await assentos(id), 200, 'no-store')
    return json({ error: 'Não encontrado' }, 404)
  } catch (error) {
    const status = error instanceof Upstream ? error.status : 502
    if (status !== 404 || seats) {
      console.error(JSON.stringify({
        event: 'ingresso.error', kind, id, status,
        upstream: error instanceof Upstream ? error.upstreamStatus : undefined,
        reason: error instanceof ContractError ? error.message : error instanceof Error ? error.name : 'unknown',
      }))
    }
    const message = seats ? 'Mapa de assentos indisponível no momento' : 'Programação indisponível no momento'
    return json({ error: status === 404 ? 'Não encontrado' : message }, status)
  }
}
