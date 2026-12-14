import { useEffect } from 'react'
import { useParams } from 'react-router'
import { getSession, type Film, type Session } from '../data/catalog'
import { isIngressoSession, useIngressoSession } from '../data/ingresso'
import { useFilm } from '../data/tmdb'
import { useBooking } from '../store/booking'

type CheckoutContext =
  | { status: 'ready'; session: Session; film: Film }
  | { status: 'loading'; session?: Session }
  | { status: 'invalid'; session?: undefined }

export function useCheckout({ restart = false } = {}): CheckoutContext {
  const { sessionId } = useParams()
  const demo = getSession(sessionId)
  const remote = useIngressoSession(demo ? undefined : sessionId)
  const film = useFilm(demo?.filmId)
  const session = demo ?? remote.data?.session
  const data = demo ? film.data : remote.data?.film
  const current = useBooking((s) => s.sessionId)
  const completed = useBooking((s) => !!s.bookingCode)
  const startSession = useBooking((s) => s.startSession)
  const initialize = !!session && (session.id !== current || (restart && completed))
  useEffect(() => {
    if (initialize && sessionId) startSession(sessionId)
  }, [initialize, sessionId, startSession])

  if (!demo && !isIngressoSession(sessionId)) return { status: 'invalid' }
  if (demo ? film.isError : remote.isError && !remote.data) return { status: 'invalid' }
  if (!session || !data || initialize) return { status: 'loading', session }
  return { status: 'ready', session, film: data }
}
