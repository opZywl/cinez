import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { PageLoader } from '../components/Checkout'
import { FilmLight } from '../components/Auditorium'
import { SceneBoundary } from '../components/SceneBoundary'
import { Ticket } from '../components/Ticket'
import { Button } from '../components/ui'
import { stillOf } from '../data/catalog'
import { isIngressoSession, useIngressoSeats } from '../data/ingresso'
import { useCheckout } from '../lib/useCheckout'
import { prefersMap } from '../lib/viewMode'
import { useAccount } from '../store/account'
import { useBooking } from '../store/booking'
import { DEMO_LAYOUT, layoutFor, occupiedSeats } from '../three/layout'
import { useScene } from '../three/sceneStore'

const Theater = lazy(() => import('../three/Theater'))

export default function ConfirmedPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const bookingCode = useBooking((s) => s.bookingCode)
  const { user, tickets } = useAccount()
  const sessionId = ctx.session?.id
  const ticket = tickets.find((t) => t.code === bookingCode && t.sessionId === sessionId)
  const firstSeat = ticket?.seats[0]
  const [showTicket, setShowTicket] = useState(() => prefersMap() || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const real = isIngressoSession(sessionId)
  const live = useIngressoSeats(real && !showTicket ? sessionId : undefined, { live: false })
  const map = live.data
  const layout = useMemo(() => (real ? (map?.seatSelection ? layoutFor(map) : undefined) : DEMO_LAYOUT), [real, map])
  const occupied = useMemo(() => {
    if (!sessionId) return new Set<string>()
    if (!real) return occupiedSeats(sessionId)
    return new Set(map?.seats.filter((s) => s.status === 'ocupado').map((s) => s.id))
  }, [sessionId, real, map])
  const blocked = useMemo(() => new Set(map?.seats.filter((s) => s.status === 'bloqueado').map((s) => s.id)), [map])
  const skip = real && (live.isError || (!!map && !map.seatSelection) || (!!layout && !!firstSeat && !layout.byId.has(firstSeat)))
  const reveal = showTicket || skip

  useEffect(() => {
    if (!firstSeat || reveal || ctx.status !== 'ready' || !layout) return
    const scene = useScene.getState()
    scene.resetScene()
    useScene.setState({ focusSeat: firstSeat, mode: 'show', playing: true })
    const dim = window.setTimeout(() => scene.setLights(0.06), 1750)
    const open = window.setTimeout(() => setShowTicket(true), 2900)
    return () => {
      window.clearTimeout(dim)
      window.clearTimeout(open)
    }
  }, [firstSeat, reveal, ctx.status, layout])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (!ticket || !user || (ticket.owner && ticket.owner !== user.email.toLowerCase())) return <Navigate to="/meus-ingressos" replace />
  const { film, session } = ctx
  const leave = (path: string) => {
    navigate(path, { replace: true, viewTransition: true })
  }

  return (
    <main data-light="off" className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[#0b090c]!">
      {!reveal ? (
        <>
          <div className="fixed inset-0">
            {layout && <SceneBoundary fallback={null} onFailure={() => setShowTicket(true)}>
              <Suspense fallback={null}>
                <Theater
                  key={layout.key}
                  layout={layout}
                  occupied={occupied}
                  blocked={blocked}
                  selected={ticket.seats}
                  palette={film.palette}
                  image={film.screen ?? film.poster}
                  caption={`${film.title} · ${session.time}`}
                  interactive={false}
                />
              </Suspense>
            </SceneBoundary>}
          </div>
          <Button variant="film" size="lg" className="fixed bottom-8 z-10" onClick={() => setShowTicket(true)}>
            Ver ingresso agora <ArrowRight size={18} />
          </Button>
        </>
      ) : (
        <>
          <FilmLight still={stillOf(film) ?? film.poster} />
          <div className="enter flex w-full min-w-0 flex-col items-center px-4 py-10 sm:py-16">
            <h1 className="headline text-center text-[clamp(4.4rem,13vw,10rem)]">Bom filme!</h1>
            <p className="mt-2 mb-9 text-center text-lg sm:mb-12">Compra confirmada. Este é o seu ingresso.</p>
            <Ticket ticket={ticket} />
            <div className="mt-10 flex flex-wrap justify-center gap-2">
              <Button size="lg" onClick={() => leave('/meus-ingressos')}>Meus ingressos</Button>
              <Button size="lg" variant="quiet" onClick={() => leave('/')}>Voltar ao início</Button>
            </div>
            <p className="mt-6 text-center text-sm text-muted">Ingresso de demonstração. Nenhuma cobrança ou reserva foi feita.</p>
          </div>
        </>
      )}
    </main>
  )
}
