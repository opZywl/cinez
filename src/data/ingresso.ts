import { queryOptions, useQuery } from '@tanstack/react-query'
import type { Catalogo, CinemaAoVivo, Estado, FilmeIngresso, MapaAssentos, Programacao, SessaoDetalhe } from '../../api/ingresso.ts'
import { BASE_URL, HAS_API } from '../lib/base'
import { paletteFor, type Film, type Rating, type Session } from './catalog'
import { queryClient } from './tmdb'

export interface Schedule {
  films: Film[]
  sessions: Session[]
  theater?: CinemaAoVivo
}

const FIVE_MINUTES = 5 * 60 * 1000
const LIVE_INTERVAL = 15 * 1000

export const isIngressoSession = (id?: string) => !!id && /^ig-\d+$/.test(id)

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}api/ingresso/${path}`)
  if (!res.ok) throw new Error(`Ingresso.com ${res.status}`)
  return res.json()
}

export const toFilm = (f: FilmeIngresso): Film => ({
  ...f,
  overview: f.overview ?? 'Sinopse ainda não disponível.',
  rating: f.rating as Rating | undefined,
  palette: paletteFor(f.id),
})

export function scheduleOptions(cinemaId?: string) {
  return queryOptions({
    queryKey: ['programacao', cinemaId],
    queryFn: async (): Promise<Schedule> => {
      const data = await get<Programacao>(`programacao/${cinemaId}`)
      return { films: data.films.map(toFilm), sessions: data.sessions, theater: data.theater }
    },
    enabled: !!cinemaId,
    staleTime: FIVE_MINUTES,
  })
}

export function useIngressoSchedule(cinemaId?: string) {
  return useQuery(scheduleOptions(cinemaId))
}

const DAY = 24 * 60 * 60 * 1000

export function useStates() {
  return useQuery({
    queryKey: ['ingresso', 'estados'],
    queryFn: () => get<Estado[]>('estados'),
    enabled: HAS_API,
    staleTime: DAY,
  })
}

export function useCityCatalog(cityId?: string) {
  return useQuery({
    queryKey: ['ingresso', 'catalogo', cityId],
    queryFn: () => get<Catalogo>(`catalogo/${cityId}`),
    enabled: HAS_API && !!cityId,
    staleTime: FIVE_MINUTES,
  })
}

function cachedSession(id: string) {
  for (const [, schedule] of queryClient.getQueriesData<Schedule>({ queryKey: ['programacao'] })) {
    const session = schedule?.sessions.find((s) => s.id === id)
    const film = session && schedule?.films.find((f) => f.id === session.filmId)
    if (session && film) return { session, film }
  }
}

const seatsKey = (id?: string) => ['assentos', id] as const
async function loadSeats(id: string) {
  const map = await get<MapaAssentos>(`assentos/${id.slice(3)}`)
  const latest = queryClient.getQueryData<MapaAssentos>(seatsKey(id))
  // Ao voltar do pagamento, a CDN ainda pode ter o mapa anterior à conferência.
  return latest && latest.updatedAt > map.updatedAt ? latest : map
}

export function useIngressoSeats(id?: string, { live = true } = {}) {
  return useQuery({
    queryKey: seatsKey(id),
    queryFn: () => loadSeats(id!),
    enabled: isIngressoSession(id),
    staleTime: live ? 0 : FIVE_MINUTES,
    refetchInterval: live ? LIVE_INTERVAL : false,
    refetchOnWindowFocus: live,
    retry: 1,
  })
}

// A conferência não pode reutilizar o polling em andamento nem o cache da CDN.
export async function fetchIngressoSeats(id: string) {
  const map = await get<MapaAssentos>(`conferencia/${id.slice(3)}`)
  await queryClient.cancelQueries({ queryKey: seatsKey(id) })
  queryClient.setQueryData(seatsKey(id), map)
  return map
}

export function onSeatsUpdate(id: string, listener: (map: MapaAssentos) => void) {
  return queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return
    const [kind, key] = event.query.queryKey
    if (kind === 'assentos' && key === id && event.query.state.data) listener(event.query.state.data as MapaAssentos)
  })
}

export function takenSeats(map: MapaAssentos, ids: string[]) {
  const free = new Set(map.seats.filter((s) => s.status === 'livre').map((s) => s.id))
  return ids.filter((id) => !free.has(id))
}

export function useIngressoSession(id?: string, { watch = false } = {}) {
  return useQuery({
    queryKey: ['sessao', id],
    queryFn: async () => {
      const data = await get<SessaoDetalhe>(`sessao/${id!.slice(3)}`)
      return { film: toFilm(data.film), session: data.session as Session }
    },
    enabled: isIngressoSession(id),
    placeholderData: () => (id ? cachedSession(id) : undefined),
    staleTime: FIVE_MINUTES,
    refetchInterval: watch ? 20_000 : false,
  })
}
