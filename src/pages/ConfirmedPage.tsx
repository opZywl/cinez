import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { ArrowRight, CircleCheck } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { PageLoader } from '../components/Checkout'
import { SceneBoundary } from '../components/SceneBoundary'
import { Ticket } from '../components/Ticket'
import { Button } from '../components/ui'
import { BASE_URL } from '../lib/base'
import { useCheckout } from '../lib/useCheckout'
import { useAccount } from '../store/account'
import { useBooking } from '../store/booking'
import { occupiedSeats } from '../three/layout'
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
  const [showTicket, setShowTicket] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const occupied = useMemo(() => sessionId ? occupiedSeats(sessionId) : new Set<string>(), [sessionId])

  useEffect(() => {
    if (!firstSeat || showTicket || ctx.status !== 'ready') return
    const scene = useScene.getState()
    scene.resetScene()
    useScene.setState({ focusSeat: firstSeat, mode: 'show', playing: true })
    const dim = window.setTimeout(() => scene.setLights(0.06), 1750)
    const reveal = window.setTimeout(() => setShowTicket(true), 2900)
    return () => {
      window.clearTimeout(dim)
      window.clearTimeout(reveal)
    }
  }, [firstSeat, showTicket, ctx.status])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (!ticket || !user || (ticket.owner && ticket.owner !== user.email.toLowerCase())) return <Navigate to="/meus-ingressos" replace />
  const { film, session } = ctx
  const leave = (path: string) => {
    navigate(path, { replace: true, viewTransition: true })
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-ink">
      <img src={`${BASE_URL}sala.webp`} alt="" className="fixed inset-0 size-full object-cover" />
      {!showTicket ? (
        <>
          <div className="fixed inset-0">
            <SceneBoundary fallback={null} onFailure={() => setShowTicket(true)}>
              <Suspense fallback={null}>
                <Theater
                  occupied={occupied}
                  selected={ticket.seats}
                  palette={film.palette}
                  image={film.screen ?? film.poster}
                  caption={`${film.title} · ${session.time}`}
                  interactive={false}
                />
              </Suspense>
            </SceneBoundary>
          </div>
          <Button variant="accent" className="fixed bottom-8 z-10" onClick={() => setShowTicket(true)}>
            Ver ingresso agora <ArrowRight size={16} />
          </Button>
        </>
      ) : (
        <div className="enter relative flex w-full min-w-0 flex-col items-center px-4 py-8 text-center sm:py-16">
          <p className="eyebrow flex items-center gap-2"><CircleCheck size={17} />Compra confirmada</p>
          <h1 className="headline mt-3 mb-7 text-4xl sm:mb-10 sm:text-6xl">Bom filme!</h1>
          <Ticket ticket={ticket} />
          <p className="mt-6 text-sm text-muted">Ingresso de demonstração. Nenhuma cobrança foi feita.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:max-w-xs max-sm:flex-col-reverse">
            <Button variant="ghost" onClick={() => leave('/')}>Voltar ao início</Button>
            <Button variant="accent" onClick={() => leave('/meus-ingressos')}>Meus ingressos</Button>
          </div>
        </div>
      )}
    </main>
  )
}
