import { useEffect } from 'react'
import { useParams } from 'react-router'
import { getSession, type Film, type Session } from '../data/catalog'
import { useFilm } from '../data/tmdb'
import { useBooking } from '../store/booking'

type CheckoutContext =
  | { status: 'ready'; session: Session; film: Film }
  | { status: 'loading'; session: Session }
  | { status: 'invalid'; session?: undefined }

export function useCheckout({ restart = false } = {}): CheckoutContext {
  const { sessionId } = useParams()
  const session = getSession(sessionId)
  const film = useFilm(session?.filmId)
  const current = useBooking((s) => s.sessionId)
  const completed = useBooking((s) => !!s.bookingCode)
  const startSession = useBooking((s) => s.startSession)
  const initialize = !!session && (session.id !== current || (restart && completed))
  useEffect(() => {
    if (initialize && sessionId) startSession(sessionId)
  }, [initialize, sessionId, startSession])

  if (!session || film.isError) return { status: 'invalid' }
  if (!film.data || initialize) return { status: 'loading', session }
  return { status: 'ready', session, film: film.data }
}
