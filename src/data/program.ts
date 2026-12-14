import { HAS_API } from '../lib/base'
import { isPast, toISODate } from '../lib/format'
import { useCinemaStore } from '../store/cinema'
import { CINEMA, nextDays, sessionsFor, type Film, type Session } from './catalog'
import { CINEMAS, type Cinema } from './cinemas'
import { useIngressoSchedule } from './ingresso'
import { useNowPlaying } from './tmdb'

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

export const cinemaById = (id?: string) => AVAILABLE_CINEMAS.find((c) => c.id === id)

const isReal = (id?: string) => CINEMAS.some((c) => c.id === id) && HAS_API

export function useCinema() {
  const id = useCinemaStore((s) => s.cinemaId)
  return cinemaById(id) ?? AVAILABLE_CINEMAS[0]
}

export interface Program {
  cinema: Cinema
  status: 'loading' | 'ready' | 'error'
  source: string
  films: Film[]
  days: string[]
  sessionsOn: (day: string) => Session[]
  retry: () => void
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
  const cinema = useCinema()
  const real = isReal(cinema.id)
  const demo = useNowPlaying(!real)
  const remote = useIngressoSchedule(real ? cinema.id : undefined)

  if (!real) {
    const films = demo.data?.films ?? []
    const sessionsOn = (day: string) => films.flatMap((f) => sessionsFor(f, day)).sort(byTime)
    const days = nextDays(7).filter((d) => sessionsOn(d).some(upcoming))
    return { cinema, status: 'ready', source: demo.data?.source ?? 'local', films, days, sessionsOn, retry: () => demo.refetch() }
  }

  const sessions = remote.data?.sessions ?? []
  return {
    cinema,
    status: remote.data ? 'ready' : remote.isError ? 'error' : 'loading',
    source: 'ingresso',
    films: remote.data?.films ?? [],
    days: daysWithSessions(sessions),
    sessionsOn: (day) => sessions.filter((s) => dayOf(s) === day),
    retry: () => remote.refetch(),
  }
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
