import { useEffect, useRef, useState } from 'react'
import { CreditCard, Info, LoaderCircle, QrCode, TriangleAlert, Wallet } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router'
import { brl } from '../lib/format'
import { CheckoutShell, PageLoader } from '../components/Checkout'
import { useCheckout } from '../lib/useCheckout'
import { useAccount } from '../store/account'
import { Button, Stepper } from '../components/ui'
import { ticketPrices, type TicketKind } from '../data/catalog'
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
          {problem && (
            <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 py-2.5 text-sm text-amber-100">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber-300" />{problem}
            </p>
          )}
          <p className="text-center text-sm text-muted">Simulação sem cobrança ou reserva de poltronas. <Link to="/termos" className="text-accent hover:underline">Termos</Link></p>
          <Button variant="accent" className="w-full" onClick={pay} disabled={paying}>
            {phase === 'checking' ? <><LoaderCircle size={16} className="animate-spin" />Confirmando poltronas…</> : phase === 'issuing' ? 'Emitindo ingresso…' : `Simular pagamento · ${brl(total)}`}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted">Entre para guardar o ingresso neste navegador.</p>
          <Button variant="accent" className="w-full" onClick={openAuth}>Entrar para pagar</Button>
        </div>
      )}
    >
      <fieldset disabled={paying}>
        <legend className="eyebrow mb-4">Ingressos · {state.seats.length} {state.seats.length === 1 ? 'poltrona' : 'poltronas'}</legend>
        <TicketTypes prices={prices} />
      </fieldset>
      <fieldset className="mt-9 grid gap-2.5" disabled={paying}>
        <legend className="eyebrow mb-4">Forma de pagamento</legend>
        {METHODS.map(({ id, label, hint, icon: Icon }) => (
          <label
            key={id}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-fg/30 has-checked:border-accent/70 has-checked:bg-accent/8 sm:gap-4 sm:px-5"
          >
            <Icon size={22} className={method === id ? 'text-accent' : 'text-muted'} />
            <span className="flex-1">
              <span className="block font-medium">{label}</span>
              <span className="text-sm text-muted">{hint}</span>
            </span>
            <input type="radio" name="method" value={id} checked={method === id} onChange={() => setMethod(id)} className="size-5 accent-accent" />
          </label>
        ))}
      </fieldset>
      <p className="mt-6 flex items-start gap-2.5 text-sm leading-relaxed text-muted">
        <Info className="mt-0.5 shrink-0 text-accent" size={17} />
        Compra de demonstração. Nenhuma cobrança será feita.
      </p>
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
    <ul className="panel divide-y divide-line px-4 sm:px-6">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center justify-between gap-3 py-4">
          <div>
            <p className="font-medium">{r.label}</p>
            <p className="mt-0.5 text-sm text-muted">{r.hint}</p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1.5 sm:flex-row sm:gap-5">
            <span className="text-sm font-medium text-accent-soft tabular-nums">{brl(r.price)}</span>
            <Stepper label={r.label} value={r.value} onChange={r.set} max={seats.length} />
          </div>
        </li>
      ))}
    </ul>
  )
}
