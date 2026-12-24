import { useEffect, useRef, useState } from 'react'
import { CreditCard, LoaderCircle, QrCode, Wallet } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router'
import { brl } from '../lib/format'
import { CheckoutShell, PageLoader } from '../components/Checkout'
import { useCheckout } from '../lib/useCheckout'
import { useAccount } from '../store/account'
import { Button, Stepper } from '../components/ui'
import { stillOf, ticketPrices, type TicketKind } from '../data/catalog'
import { fetchIngressoSeats, isIngressoSession, takenSeats } from '../data/ingresso'
import { cinemaById } from '../data/program'
import { lineItems, totalOf, useBooking } from '../store/booking'

const METHODS = [
  { id: 'pix', label: 'Pix', hint: 'Aprovação na hora', icon: QrCode },
  { id: 'card', label: 'Cartão de crédito', hint: 'Em até 3× sem juros', icon: CreditCard },
  { id: 'wallet', label: 'Carteira digital', hint: 'Pelo celular', icon: Wallet },
] as const

export default function PaymentPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const state = useBooking()
  const [method, setMethod] = useState<(typeof METHODS)[number]['id']>('pix')
  const [phase, setPhase] = useState<'idle' | 'checking' | 'issuing'>('idle')
  const [problem, setProblem] = useState('')
  const paying = phase !== 'idle'
  const timer = useRef<number>(undefined)
  const active = useRef(false)
  const { user, openAuth, addTicket } = useAccount()
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      window.clearTimeout(timer.current)
    }
  }, [])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  const { film, session } = ctx
  if (!state.seats.length || state.sessionId !== session.id) return <Navigate to={`/compra/${session.id}/assentos`} replace />
  if (state.bookingCode && !paying) return <Navigate to={`/compra/${session.id}/confirmado`} replace />

  const prices = ticketPrices(session)
  const total = totalOf(lineItems(state, prices))
  const pay = async () => {
    if (!user || paying) return
    setProblem('')
    if (isIngressoSession(session.id)) {
      setPhase('checking')
      try {
        const fresh = await fetchIngressoSeats(session.id)
        if (!active.current || useBooking.getState().sessionId !== session.id) return
        const lost = takenSeats(fresh, state.seats)
        if (lost.length) {
          navigate(`/compra/${session.id}/assentos`, { state: { lost } })
          useBooking.getState().removeSeats(lost)
          return
        }
      } catch {
        setPhase('idle')
        setProblem('Não conseguimos confirmar as poltronas com o Ingresso.com. Tente de novo.')
        return
      }
    }
    setPhase('issuing')
    timer.current = window.setTimeout(() => {
      if (useAccount.getState().user !== user || useBooking.getState().sessionId !== session.id) {
        setPhase('idle')
        return
      }
      const code = state.confirm()
      addTicket({
        code,
        sessionId: session.id,
        filmId: film.id,
        filmTitle: film.title,
        duration: film.duration,
        poster: film.poster,
        still: stillOf(film),
        date: session.date,
        time: session.time,
        room: session.room,
        format: session.format,
        cinema: cinemaById(session.cinemaId)?.name,
        seats: state.seats,
        total,
        ticketPrice: session.price,
        purchasedAt: new Date().toISOString(),
      })
      navigate(`/compra/${session.id}/confirmado`, { viewTransition: true, replace: true })
    }, 900)
  }

  return (
    <CheckoutShell
      step="pagamento"
      film={film}
      session={session}
      title="Pagamento"
      subtitle="Confira os ingressos e escolha como pagar."
      action={user ? (
        <div className="space-y-3">
          {problem && <p role="alert" className="font-semibold text-danger">{problem}</p>}
          <Button size="lg" className="w-full" onClick={pay} disabled={paying}>
            {phase === 'checking' ? <><LoaderCircle size={18} className="animate-spin" />Confirmando poltronas…</> : phase === 'issuing' ? 'Emitindo ingresso…' : `Simular pagamento de ${brl(total)}`}
          </Button>
          <p className="text-center text-sm text-muted">Simulação sem cobrança ou reserva de poltronas. <Link to="/termos" className="text-fg underline underline-offset-2 hover:text-accent">Termos</Link></p>
        </div>
      ) : (
        <div className="space-y-3">
          <Button size="lg" className="w-full" onClick={openAuth}>Entrar para pagar</Button>
          <p className="text-center text-sm text-muted">Entre para guardar o ingresso neste navegador.</p>
        </div>
      )}
    >
      <fieldset disabled={paying}>
        <legend className="headline text-[2.3rem]">Ingressos para {state.seats.length} {state.seats.length === 1 ? 'poltrona' : 'poltronas'}</legend>
        <TicketTypes prices={prices} />
      </fieldset>
      <fieldset className="mt-12" disabled={paying}>
        <legend className="headline text-[2.3rem]">Forma de pagamento</legend>
        <div className="mt-4 grid gap-2.5 md:grid-cols-3">
          {METHODS.map(({ id, label, hint, icon: Icon }) => (
            <label
              key={id}
              className="relative flex cursor-pointer items-center gap-4 rounded-card bg-elevated p-4 transition-shadow hover:shadow-[inset_0_0_0_1.5px_var(--color-subtle)] has-checked:shadow-[inset_0_0_0_3px_var(--color-fg)] has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent md:flex-col md:items-start md:p-5"
            >
              <Icon size={30} strokeWidth={1.9} />
              <span className="flex-1">
                <span className="block text-lg leading-snug font-semibold">{label}</span>
                <span className="text-muted">{hint}</span>
              </span>
              <input type="radio" name="method" value={id} checked={method === id} onChange={() => setMethod(id)} className="size-5 accent-fg outline-none md:absolute md:top-5 md:right-5" />
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-6 text-muted">Compra de demonstração. Nenhuma cobrança será feita.</p>
    </CheckoutShell>
  )
}

function TicketTypes({ prices }: { prices: Record<TicketKind, number> }) {
  const { seats, meia, setMeia } = useBooking()
  const rows = [
    { label: 'Inteira', hint: 'Ingresso padrão', price: prices.inteira, value: seats.length - meia, set: (n: number) => setMeia(seats.length - n) },
    { label: 'Meia-entrada', hint: 'Apresente o comprovante na entrada', price: prices.meia, value: meia, set: setMeia },
  ]
  return (
    <ul className="mt-3 border-t-2 border-fg">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center justify-between gap-4 border-b border-line py-4">
          <div className="min-w-0">
            <p className="text-lg leading-snug font-semibold">{r.label}</p>
            <p className="text-muted">{r.hint}</p>
          </div>
          <div className="flex shrink-0 items-center gap-4 max-sm:flex-col max-sm:items-end max-sm:gap-2 sm:gap-8">
            <span className="clock text-[1.7rem]">{brl(r.price)}</span>
            <Stepper label={r.label} value={r.value} onChange={r.set} max={seats.length} />
          </div>
        </li>
      ))}
    </ul>
  )
}
