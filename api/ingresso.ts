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
  originalTitle?: string
  overview?: string
  genres: string[]
  duration?: number
  rating?: string
  ratingNote?: string
  year?: number
  country?: string
  distributor?: string
  director?: string
  cast: string[]
  poster?: string
  screen?: string
  trailer?: string
  premiere?: string
  presale?: boolean
  comingSoon?: boolean
  reexhibition?: boolean
  pageUrl?: string
  tags?: string[]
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
  soldOut?: boolean
  blockMessage?: string
  midnightMessage?: string
  seatSelection?: boolean
  bomboniere?: boolean
}

export interface CinemaAoVivo {
  id: string
  name: string
  chain: string
  cityId: string
  city: string
  address: string
  phone?: string
  rooms?: number
  lat?: number
  lng?: number
  url?: string
  bomboniere?: boolean
}

export interface Catalogo {
  films: FilmeIngresso[]
  premieres: FilmeIngresso[]
  highlights: string[]
  theaters: CinemaAoVivo[]
}

export interface Estado {
  uf: string
  name: string
  cities: { id: string; name: string }[]
}

export interface Programacao {
  films: FilmeIngresso[]
  sessions: SessaoIngresso[]
  theater?: CinemaAoVivo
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
  originalTitle?: string
  synopsis?: string
  cast?: string
  director?: string
  duration?: string | number
  contentRating?: string
  releaseYear?: string | number
  countryOrigin?: string
  distributor?: string
  genres?: string[]
  tags?: string[]
  images?: { url: string; type: string }[]
  trailers?: { url?: string }[]
  rooms?: { name: string; sessions?: RawSession[] }[]
  inPreSale?: boolean
  isReexhibition?: boolean
  isComingSoon?: boolean
  isPlaying?: boolean
  premiereDate?: { localDate?: string }
  siteURL?: string
  ratingDescriptors?: string[]
  ratingDetails?: { description?: string }
}

interface RawSession {
  id: string
  time?: string | null
  room?: string
  type?: string[]
  types?: { name?: string; alias?: string; display?: boolean }[]
  price?: number
  siteURL?: string
  enabled?: boolean
  blockMessage?: string
  midnightMessage?: string
  hasSeatSelection?: boolean
  date?: { localDate?: string; hour?: string }
  realDate?: { localDate?: string; hour?: string }
  theater?: { id?: string | number }
  event?: RawMovie
}

interface RawTheater {
  id: string | number
  name: string
  cityId?: string | number
  cityName?: string
  corporation?: string
  address?: string
  number?: string
  neighborhood?: string
  telephones?: string[]
  totalRooms?: number
  geolocation?: { lat?: number; lng?: number }
  siteURL?: string
  properties?: { hasBomboniere?: boolean }
}

interface RawHighlight {
  event?: RawMovie
}

interface RawState {
  name?: string
  uf?: string
  cities?: { id?: string | number; name?: string }[]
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
    this.status = status === 404 || status === 204 ? 404 : 502
  }
}

class ContractError extends Error {}

async function request<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok || res.status === 204) throw new Upstream(res.status)
  return res.json() as Promise<T>
}

function emptyList(error: unknown): [] {
  if (error instanceof Upstream && error.upstreamStatus === 204) return []
  throw error
}

const get = <T>(path: string) => request<T>(`${API}${path}`)
const content = <T>(path: string) => request<T>(`${API}${path}${path.includes('?') ? '&' : '?'}partnership=${PARTNER}`)
const sales = <T>(path: string) => request<T>(`${SALES}${path}`)

function asList<T>(value: T[] | { items?: T[] } | null | undefined): T[] {
  if (Array.isArray(value)) return value
  return value?.items ?? []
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

const text = (value?: string) => value?.trim() || undefined
const dayOf = (value?: { localDate?: string }) => value?.localDate?.slice(0, 10) || undefined

function toFilm(movie: RawMovie, details: RawMovie = movie): FilmeIngresso {
  const original = text(details.originalTitle ?? movie.originalTitle)
  const described = text(details.ratingDetails?.description ?? movie.ratingDetails?.description)
  const descriptors = (details.ratingDescriptors ?? movie.ratingDescriptors)?.filter(Boolean).join(', ')
  const note = described && !/verifique|consulte/i.test(described) ? described : descriptors
  const playing = details.isPlaying ?? movie.isPlaying
  const soon = details.isComingSoon ?? movie.isComingSoon
  const tags = (movie.tags?.length ? movie.tags : details.tags)?.filter(Boolean)
  return {
    id: `ig-${movie.id}`,
    title: movie.title,
    originalTitle: original && original.localeCompare(movie.title, 'pt-BR', { sensitivity: 'base' }) ? original : undefined,
    overview: text(details.synopsis ?? movie.synopsis),
    genres: movie.genres?.length ? movie.genres : details.genres ?? [],
    duration: Number(movie.duration ?? details.duration) || undefined,
    rating: rating(movie.contentRating ?? details.contentRating),
    ratingNote: note,
    year: Number(movie.releaseYear ?? details.releaseYear) || undefined,
    country: text(details.countryOrigin ?? movie.countryOrigin),
    distributor: text(details.distributor ?? movie.distributor),
    director: text(details.director ?? movie.director),
    cast: people(details.cast || movie.cast).slice(0, 4),
    poster: image(movie, 'PosterPortrait') ?? image(details, 'PosterPortrait'),
    screen: image(movie, 'PosterHorizontal') ?? image(details, 'PosterHorizontal'),
    trailer: youtube(movie) ?? youtube(details),
    premiere: dayOf(details.premiereDate ?? movie.premiereDate),
    presale: (details.inPreSale ?? movie.inPreSale) || undefined,
    comingSoon: soon === true || playing === false ? true : undefined,
    reexhibition: (details.isReexhibition ?? movie.isReexhibition) || undefined,
    pageUrl: details.siteURL || movie.siteURL || undefined,
    tags: tags?.length ? tags : undefined,
  }
}

const ALIAS: Record<string, string> = { Vip: 'VIP', 'D-Box': 'D-BOX', 'Infinity Vision': 'INFINITY VISION' }
const isFormat = (value: string): value is Formato => (FORMATS as readonly string[]).includes(value)

function sessionTags(raw: RawSession) {
  const listed = raw.types?.filter((t) => t.display !== false && t.name && t.name !== 'Normal' && !isFormat(t.name))
  const names = listed?.length
    ? listed.map((t) => t.alias?.trim() || t.name!.trim())
    : (raw.type ?? []).filter((t) => t !== 'Normal' && !isFormat(t)).map((t) => ALIAS[t] ?? t)
  return [...new Set(names.filter(Boolean))]
}

function toSession(raw: RawSession, filmId: string, cinemaId: string, room: string, day: string): SessaoIngresso {
  const named = raw.types?.map((t) => t.name).filter((name): name is string => !!name) ?? []
  const types = raw.type?.length ? raw.type : named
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
    tags: sessionTags(raw),
    price: raw.price && raw.price > 0 ? Math.round(raw.price * 100) / 100 : undefined,
    buyUrl: raw.siteURL || undefined,
    soldOut: raw.enabled === false || undefined,
    blockMessage: raw.enabled === false ? text(raw.blockMessage) : undefined,
    midnightMessage: text(raw.midnightMessage),
    seatSelection: raw.hasSeatSelection || undefined,
  }
}

function toTheater(raw: RawTheater): CinemaAoVivo {
  const street = [raw.address, raw.number].filter(Boolean).join(', ')
  const area = [raw.neighborhood, raw.cityName].filter(Boolean).join(', ')
  return {
    id: String(raw.id),
    name: raw.name,
    chain: raw.corporation || raw.name,
    cityId: String(raw.cityId ?? ''),
    city: raw.cityName ?? '',
    address: area ? `${street} · ${area}` : street,
    phone: raw.telephones?.map((p) => p.trim()).find(Boolean),
    rooms: raw.totalRooms || undefined,
    lat: raw.geolocation?.lat,
    lng: raw.geolocation?.lng,
    url: raw.siteURL,
    bomboniere: typeof raw.properties?.hasBomboniere === 'boolean' ? raw.properties.hasBomboniere : undefined,
  }
}

async function optional<T>(path: string): Promise<T | undefined> {
  try {
    return await content<T>(path)
  } catch {
    return undefined
  }
}

async function catalogo(cityId: string): Promise<Catalogo> {
  const [now, soon, highlights, theaters] = await Promise.all([
    optional<RawMovie[] | { items?: RawMovie[] }>(`/templates/nowplaying/${cityId}`),
    optional<RawMovie[] | { items?: RawMovie[] }>(`/templates/soon/${cityId}`),
    optional<RawHighlight[]>(`/templates/highlights/${cityId}`),
    optional<RawTheater[]>(`/theaters/city/${cityId}`),
  ])
  const films = asList(now).filter((m) => m?.id && m.title).map((m) => toFilm(m))
  const playing = new Set(films.map((f) => f.id))
  const premieres = asList(soon)
    .filter((m) => m?.id && m.title && !playing.has(`ig-${m.id}`))
    .map((m) => toFilm(m))
  return {
    films,
    premieres,
    highlights: (highlights ?? []).flatMap((h) => (h.event?.id ? [`ig-${h.event.id}`] : [])),
    theaters: (theaters ?? []).filter((t) => t?.id && t.name).map(toTheater),
  }
}

async function programacao(cinemaId: string): Promise<Programacao> {
  const known = CINEMAS.find((c) => c.id === cinemaId)
  const live = await optional<RawTheater[] | RawTheater>(`/theaters/${cinemaId}`)
  const theaters = Array.isArray(live) ? live : live ? [live] : []
  const theater = theaters.find((t) => String(t.id) === cinemaId) ?? theaters[0]
  const liveTheater = theater ? toTheater(theater) : undefined
  const cityId = known?.cityId || (theater?.cityId != null ? String(theater.cityId) : '')
  if (!cityId) throw new Upstream(404)
  const cinema = known ?? {
    id: String(theater?.id ?? cinemaId),
    cityId,
    name: theater?.name ?? '',
    chain: theater?.corporation ?? '',
    place: theater?.name ?? '',
    city: theater?.cityName ?? '',
    address: '',
  }
  const [days, events] = await Promise.all([
    get<RawDay[]>(`/sessions/city/${cityId}/theater/${cinema.id}/partnership/${PARTNER}`).catch(emptyList),
    get<RawMovie[] | { items?: RawMovie[] }>(`/events/city/${cityId}/partnership/${PARTNER}`).catch(() => []),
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
          sessions.push({ ...toSession(raw, film.id, cinema.id, room.name, day.date), bomboniere: liveTheater?.bomboniere })
          shows.set(film.id, (shows.get(film.id) ?? 0) + 1)
        }
      }
    }
  }
  sessions.sort((a, b) => a.day.localeCompare(b.day) || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const ranked = [...films.values()].sort((a, b) => (shows.get(b.id) ?? 0) - (shows.get(a.id) ?? 0))
  return { films: ranked, sessions, theater: liveTheater }
}

async function sessao(id: string): Promise<SessaoDetalhe> {
  const raw = await get<RawSession>(`/sessions/${id}/partnership/${PARTNER}`)
  const cinemaId = String(raw.theater?.id ?? '')
  if (!cinemaId || !raw.event) throw new Upstream(404)
  const film = toFilm(raw.event)
  const day = raw.date?.localDate?.slice(0, 10) ?? ''
  const live = await optional<RawTheater[] | RawTheater>(`/theaters/${cinemaId}`)
  const theaters = Array.isArray(live) ? live : live ? [live] : []
  const theater = theaters.find((item) => String(item.id) === cinemaId) ?? theaters[0]
  return { film, session: { ...toSession(raw, film.id, cinemaId, raw.room ?? '', day), bomboniere: theater ? toTheater(theater).bomboniere : undefined } }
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
  const cinemaId = String(info.theatre?.id ?? '')
  if (!cinemaId) throw new Upstream(404)
  const section = info.sections?.find((s) => s.hasSeatSelection !== false) ?? info.sections?.[0]
  const seatSelection = !!section && info.hasSeatSelection !== false && section.hasSeatSelection !== false
  const base = {
    sessionId: `ig-${id}`,
    cinemaId,
    sectionId: section ? String(section.id) : '',
    maxTickets: Math.max(1, Math.min(10, Number(info.maxTickets) || 8)),
  }
  if (!section || !seatSelection) return { ...base, updatedAt: new Date().toISOString(), lines: 0, cols: 0, rows: [], seats: [], seatSelection: false }
  const map = await sales<RawSeatMap>(`/sessions/${id}/sections/${section.id}/seats`)
  const layout = toSeatMap(map, id)
  return { ...base, ...layout, updatedAt: new Date().toISOString(), seatSelection: true }
}

const REGION_CITIES = ['14', '195']

function dedupeFilms(films: FilmeIngresso[]) {
  const map = new Map<string, FilmeIngresso>()
  for (const film of films) if (!map.has(film.id)) map.set(film.id, film)
  return [...map.values()]
}

function toStates(raw: RawState[]): Estado[] {
  return raw
    .map((state) => ({
      uf: state.uf?.trim() ?? '',
      name: state.name?.trim() ?? '',
      cities: (state.cities ?? [])
        .filter((city) => city.id != null && city.name?.trim())
        .map((city) => ({ id: String(city.id), name: city.name!.trim() }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }))
    .filter((state) => state.uf && state.name && state.cities.length)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

async function estados() {
  return toStates(await content<RawState[]>('/states'))
}

async function regiao(): Promise<Catalogo> {
  const cities = await Promise.all(REGION_CITIES.map((city) => catalogo(city)))
  const films = dedupeFilms(cities.flatMap((c) => c.films))
  const playing = new Set(films.map((f) => f.id))
  return {
    films,
    premieres: dedupeFilms(cities.flatMap((c) => c.premieres)).filter((f) => !playing.has(f.id)),
    highlights: [...new Set(cities.flatMap((c) => c.highlights))],
    theaters: cities.flatMap((c) => c.theaters),
  }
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
  if ((kind === 'regiao' || kind === 'estados') && !id) {
    try {
      return json(kind === 'estados' ? await estados() : await regiao())
    } catch (error) {
      console.error(JSON.stringify({ event: 'ingresso.error', kind, reason: error instanceof Error ? error.name : 'unknown' }))
      return json({ error: 'Programação indisponível no momento' }, 502)
    }
  }
  if (!/^\d{1,12}$/.test(id)) return json({ error: 'Não encontrado' }, 404)
  const seats = kind === 'assentos' || kind === 'conferencia'
  try {
    if (kind === 'catalogo') return json(await catalogo(id))
    if (kind === 'cinemas') {
      const raw = await optional<RawTheater[]>(`/theaters/city/${id}`)
      return json((raw ?? []).filter((t) => t?.id && t.name).map(toTheater))
    }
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
