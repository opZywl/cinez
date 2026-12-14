import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { PageLoader } from '../components/Checkout'
import { useCheckout } from '../lib/useCheckout'
import { Ticket } from '../components/Ticket'
import { Button } from '../components/ui'
import { gsap } from '../lib/useReveal'
import { lineItems, totalOf, useBooking } from '../store/booking'
import { occupiedSeats } from '../three/layout'
import { useScene } from '../three/sceneStore'

const Theater = lazy(() => import('../three/Theater'))

export default function ConfirmedPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const booking = useBooking()
  const [showTicket, setShowTicket] = useState(false)
  const ticketRef = useRef<HTMLDivElement>(null)
  const sessionId = ctx.session?.id
  const occupied = useMemo(() => (sessionId ? occupiedSeats(sessionId) : new Set<string>()), [sessionId])
  const firstSeat = booking.seats[0]

  useEffect(() => {
    if (!firstSeat) return
    const scene = useScene.getState()
    scene.resetScene()
    useScene.setState({ focusSeat: firstSeat, mode: 'show', playing: true })
    const timers = [
      window.setTimeout(() => scene.setLights(0.06), 2200),
      window.setTimeout(() => setShowTicket(true), 5200),
    ]
    return () => timers.forEach(clearTimeout)
  }, [firstSeat])

  useLayoutEffect(() => {
    if (!showTicket || !ticketRef.current) return
    gsap.fromTo(
      ticketRef.current,
      { autoAlpha: 0, y: 30, scale: 0.94, filter: 'blur(8px)' },
      { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' },
    )
  }, [showTicket])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (!booking.bookingCode || !firstSeat) return <Navigate to={`/compra/${ctx.session.id}/assentos`} replace />
  const { film, session } = ctx

  return (
    <div className="fixed inset-0 bg-black">
      <Suspense fallback={<PageLoader label="Preparando a sessão…" />}>
        <Theater
          occupied={occupied}
          selected={booking.seats}
          palette={film.palette}
          image={film.screen ?? film.poster}
          caption={`${film.title} · ${session.time}`}
          interactive={false}
        />
      </Suspense>

      {showTicket && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 bg-black/35 px-4">
          <div ref={ticketRef} className="flex w-full flex-col items-center gap-6">
            <Ticket
              title={film.title}
              date={session.date}
              time={session.time}
              room={session.room}
              sessionId={session.id}
              seats={booking.seats}
              code={booking.bookingCode}
              total={totalOf(lineItems(booking))}
            />
            <p className="text-center text-sm text-white/70">Tudo certo. Mostre este código na entrada da sala. Bom filme.</p>
            <div className="flex gap-3">
              <Button
                variant="ghost"
                onClick={() => {
                  booking.reset()
                  navigate('/', { viewTransition: true })
                }}
              >
                Voltar ao início
              </Button>
              <Button
                variant="accent"
                onClick={() => {
                  booking.reset()
                  navigate('/meus-ingressos', { viewTransition: true })
                }}
              >
                Meus ingressos
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
