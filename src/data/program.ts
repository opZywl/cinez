import { useEffect } from 'react'
import { HAS_API } from '../lib/base'
import { isPast, toISODate } from '../lib/format'
import { useCinemaStore } from '../store/cinema'
import { CINEMA, nextDays, sessionsFor, type Film, type Session } from './catalog'
import { CINEMAS, type Cinema } from './cinemas'
import { toFilm as ingressoFilm, useCityCatalog, useIngressoSchedule, type Schedule } from './ingresso'
import type { CinemaAoVivo, FilmeIngresso } from '../../api/ingresso.ts'
import { queryClient, useFilm, useNowPlaying } from './tmdb'
import type { Catalogo } from '../../api/ingresso.ts'

export const DEMO_CINEMA: Cinema = {
  id: 'cinez',
  cityId: '',
  name: 'Cinez',
  chain: 'Cinez',
  place: 'Sala de demonstração',
  city: 'Hortolândia',
  address: CINEMA.address,
}

export const AVAILABLE_CINEMAS = HAS_API ? [...CINEMAS, DEMO_CINEMA] : [DEMO_CINEMA]

export function cinemaById(id?: string) {
  for (const [, data] of queryClient.getQueriesData<Catalogo>({ queryKey: ['ingresso', 'catalogo'] })) {
    const live = data?.theaters.find((t) => t.id === id)
    if (live) return fromTheater(live)
  }
  for (const [, schedule] of queryClient.getQueriesData<Schedule>({ queryKey: ['programacao'] })) {
    const theater = schedule?.theater
    if (id && theater && theater.id === id) return fromTheater(theater)
  }
  return AVAILABLE_CINEMAS.find((c) => c.id === id)
}

const isReal = (id?: string) => !!id && id !== DEMO_CINEMA.id && HAS_API

function placeOf(t: CinemaAoVivo) {
  let place = t.name.trim()
  if (t.chain && place.toLowerCase().startsWith(t.chain.toLowerCase())) place = place.slice(t.chain.length).trim()
  if (t.city && place.toLowerCase().endsWith(t.city.toLowerCase())) place = place.slice(0, -t.city.length).trim()
  return place || t.name
}

const calm = (name: string) => (name.length > 5 && name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name)

function fromTheater(t: CinemaAoVivo): Cinema {
  const known = CINEMAS.find((c) => c.id === t.id)
  const live = { phone: t.phone, rooms: t.rooms, lat: t.lat, lng: t.lng, url: t.url ?? known?.url, bomboniere: t.bomboniere }
  if (known) return { ...known, ...live }
  return {
    id: t.id,
    cityId: t.cityId,
    name: t.name,
    chain: calm(t.chain),
    place: placeOf(t),
    city: t.city,
    address: t.address,
    ...live,
  }
}

const NO_THEATERS: CinemaAoVivo[] = []

export function useCinemas() {
  const cityId = useCinemaStore((s) => s.cityId) || CINEMAS[0].cityId
  const id = useCinemaStore((s) => s.cinemaId)
  const setCinema = useCinemaStore((s) => s.setCinema)
  const region = useCityCatalog(HAS_API ? cityId : undefined)
  const theaters = region.data?.theaters ?? NO_THEATERS
  const list = theaters.length ? [...theaters.map(fromTheater), DEMO_CINEMA] : AVAILABLE_CINEMAS
  useEffect(() => {
    if (id === DEMO_CINEMA.id || !theaters.length || theaters.some((t) => t.id === id)) return
    setCinema(theaters[0].id)
  }, [theaters, id, setCinema])
  return { list, cinema: list.find((c) => c.id === id) ?? list[0], region, cityId }
}

export function useCinema() {
  return useCinemas().cinema
}

export interface Program {
  cinema: Cinema
  cinemas: Cinema[]
  status: 'loading' | 'ready' | 'error'
  source: string
  films: Film[]
  premieres: Film[]
  highlights: string[]
  days: string[]
  sessionsOn: (day: string) => Session[]
  retry: () => void
  failedAt?: number
}

function fillFilm(film: Film, extra?: FilmeIngresso): Film {
  if (!extra) return film
  const missing = !film.overview || film.overview.startsWith('Sinopse ainda')
  return {
    ...film,
    originalTitle: film.originalTitle ?? extra.originalTitle,
    country: film.country ?? extra.country,
    distributor: film.distributor ?? extra.distributor,
    premiere: film.premiere ?? extra.premiere,
    presale: film.presale ?? extra.presale,
    comingSoon: film.comingSoon ?? extra.comingSoon,
    reexhibition: film.reexhibition ?? extra.reexhibition,
    ratingNote: film.ratingNote ?? extra.ratingNote,
    pageUrl: film.pageUrl ?? extra.pageUrl,
    poster: film.poster ?? extra.poster,
    screen: film.screen ?? extra.screen,
    trailer: film.trailer ?? extra.trailer,
    director: film.director ?? extra.director,
    overview: missing && extra.overview ? extra.overview : film.overview,
    cast: film.cast.length ? film.cast : extra.cast,
  }
}

const MAX_DAYS = 14
const dayOf = (s: Session) => s.day ?? s.date
const upcoming = (s: Session) => !isPast(s.date, s.time)
const byTime = (a: Session, b: Session) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)

function daysWithSessions(sessions: Session[]) {
  const today = toISODate(new Date())
  return [...new Set(sessions.filter((s) => dayOf(s) >= today && upcoming(s)).map(dayOf))].sort().slice(0, MAX_DAYS)
}

export function useProgram(): Program {
  const { cinema: selected, list, region } = useCinemas()
  const real = isReal(selected.id)
  const demo = useNowPlaying(!real)
  const remote = useIngressoSchedule(real ? selected.id : undefined)
  const catalog = new Map([...(region.data?.films ?? []), ...(region.data?.premieres ?? [])].map((f) => [f.id, f]))
  const highlights = region.data?.highlights ?? []
  const premieres = (region.data?.premieres ?? []).map(ingressoFilm).sort((a, b) => (a.premiere ?? '9999').localeCompare(b.premiere ?? '9999'))

  if (!real) {
    const films = demo.data?.films ?? []
    const sessionsOn = (day: string) => films.flatMap((f) => sessionsFor(f, day)).sort(byTime)
    const days = nextDays(7).filter((d) => sessionsOn(d).some(upcoming))
    return { cinema: selected, cinemas: list, status: 'ready', source: demo.data?.source ?? 'local', films, premieres: [], highlights: [], days, sessionsOn, retry: () => demo.refetch() }
  }

  const live = remote.data?.theater
  const cinema = live ? { ...selected, phone: live.phone ?? selected.phone, rooms: live.rooms ?? selected.rooms, bomboniere: live.bomboniere, url: live.url ?? selected.url } : selected
  const featured = new Set(highlights)
  const sessions = remote.data?.sessions ?? []
  const films = (remote.data?.films ?? [])
    .map((f) => fillFilm(f, catalog.get(f.id)))
    .sort((a, b) => Number(featured.has(b.id)) - Number(featured.has(a.id)))
  return {
    cinema,
    cinemas: list,
    status: remote.data ? 'ready' : remote.isError ? 'error' : 'loading',
    source: 'ingresso',
    films,
    premieres,
    highlights,
    days: daysWithSessions(sessions),
    sessionsOn: (day) => sessions.filter((s) => dayOf(s) === day),
    retry: () => remote.refetch(),
    failedAt: remote.isError ? remote.errorUpdatedAt : undefined,
  }
}

export function useResolvedFilm(id?: string) {
  const program = useProgram()
  const cityId = useCinemaStore((s) => s.cityId) || CINEMAS[0].cityId
  const ingresso = !!id?.startsWith('ig-')
  const catalog = useCityCatalog(ingresso ? cityId : undefined)
  const remote = useFilm(ingresso ? undefined : id)
  const listed = [...program.films, ...program.premieres].find((film) => film.id === id)
  const raw = [...(catalog.data?.films ?? []), ...(catalog.data?.premieres ?? [])].find((film) => film.id === id)
  const film = listed ?? (raw ? ingressoFilm(raw) : remote.data)
  const loading = !film && (ingresso ? catalog.isLoading || program.status === 'loading' : remote.isLoading)
  return { film, loading, program }
}

export function useFilmSessions(film: Film, cinemaId?: string) {
  const real = film.id.startsWith('ig-') && isReal(cinemaId)
  const remote = useIngressoSchedule(real ? cinemaId : undefined)
  if (!real) {
    const on = (day: string) => sessionsFor(film, day)
    return { days: nextDays(7).filter((d) => on(d).some(upcoming)), on, dayOf }
  }
  const sessions = (remote.data?.sessions ?? []).filter((s) => s.filmId === film.id)
  return { days: daysWithSessions(sessions), on: (day: string) => sessions.filter((s) => dayOf(s) === day), dayOf }
}
