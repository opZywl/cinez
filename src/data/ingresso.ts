import { useQuery } from '@tanstack/react-query'
import type { FilmeIngresso, Programacao, SessaoDetalhe } from '../../api/ingresso.ts'
import { BASE_URL } from '../lib/base'
import { paletteFor, type Film, type Rating, type Session } from './catalog'
import { queryClient } from './tmdb'

export interface Schedule {
  films: Film[]
  sessions: Session[]
}

const FIVE_MINUTES = 5 * 60 * 1000

export const isIngressoSession = (id?: string) => !!id && /^ig-\d+$/.test(id)

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}api/ingresso/${path}`)
  if (!res.ok) throw new Error(`Ingresso.com ${res.status}`)
  return res.json()
}

const toFilm = (f: FilmeIngresso): Film => ({
  ...f,
  overview: f.overview ?? 'Sinopse ainda não disponível.',
  rating: f.rating as Rating | undefined,
  palette: paletteFor(f.id),
})

export function useIngressoSchedule(cinemaId?: string) {
  return useQuery({
    queryKey: ['programacao', cinemaId],
    queryFn: async (): Promise<Schedule> => {
      const data = await get<Programacao>(`programacao/${cinemaId}`)
      return { films: data.films.map(toFilm), sessions: data.sessions }
    },
    enabled: !!cinemaId,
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

export function useIngressoSession(id?: string) {
  return useQuery({
    queryKey: ['sessao', id],
    queryFn: async () => {
      const data = await get<SessaoDetalhe>(`sessao/${id!.slice(3)}`)
      return { film: toFilm(data.film), session: data.session as Session }
    },
    enabled: isIngressoSession(id),
    placeholderData: () => (id ? cachedSession(id) : undefined),
    staleTime: FIVE_MINUTES,
  })
}
