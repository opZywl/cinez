import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { brl } from '../lib/format'
import { CheckoutShell, PageLoader, useCheckout } from '../components/Checkout'
import { useAccount } from '../store/account'
import { Button, Stepper } from '../components/ui'
import { TICKET_PRICES } from '../data/catalog'
import { lineItems, totalOf, useBooking } from '../store/booking'

const METHODS = [
  { id: 'pix', label: 'Pix', hint: 'Aprovação na hora.' },
  { id: 'card', label: 'Cartão de crédito', hint: 'Em até 3× sem juros.' },
  { id: 'wallet', label: 'Carteira digital', hint: 'Pague com o celular.' },
] as const

export default function PaymentPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const state = useBooking()
  const [method, setMethod] = useState<(typeof METHODS)[number]['id']>('pix')
  const [paying, setPaying] = useState(false)
  const user = useAccount((s) => s.user)
  const openAuth = useAccount((s) => s.openAuth)
  const addTicket = useAccount((s) => s.addTicket)
  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (state.seats.length === 0) return <Navigate to={`/compra/${ctx.session.id}/assentos`} replace />

  const total = totalOf(lineItems(state))
  const pay = () => {
    setPaying(true)
    window.setTimeout(() => {
      const code = state.confirm()
      const { film, session } = ctx
      addTicket({
        code,
        sessionId: session.id,
        filmId: film.id,
        filmTitle: film.title,
        poster: film.poster,
        date: session.date,
        time: session.time,
        room: session.room,
        seats: state.seats,
        total,
        purchasedAt: new Date().toISOString(),
      })
      navigate(`/compra/${ctx.session.id}/confirmado`, { viewTransition: true })
    }, 1400)
  }

  return (
    <CheckoutShell
      step="pagamento"
      film={ctx.film}
      session={ctx.session}
      title="Pagamento."
      subtitle="Confira seus ingressos e escolha como pagar."
      action={
        !user ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">Entre na sua conta para finalizar. O ingresso fica salvo nela.</p>
            <Button variant="accent" className="w-full" onClick={openAuth}>
              Entrar para pagar
            </Button>
          </div>
        ) : (
        <Button variant="accent" className="w-full" onClick={pay} disabled={paying}>
          {paying ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" /> Processando…
            </>
          ) : (
            `Pagar ${brl(total)}`
          )}
        </Button>
        )
      }
    >
      <TicketTypes />

      <h2 className="eyebrow mt-12 mb-4">Forma de pagamento</h2>
      <fieldset className="space-y-3">
        <legend className="sr-only">Forma de pagamento</legend>
        {METHODS.map((m) => (
          <label
            key={m.id}
            className={`flex cursor-pointer items-center justify-between rounded-2xl border p-5 transition ${
              method === m.id ? 'border-accent bg-accent/[0.06]' : 'border-line hover:border-white/25'
            }`}
          >
            <div>
              <p className="font-medium">{m.label}</p>
              <p className="text-sm text-muted">{m.hint}</p>
            </div>
            <input
              type="radio"
              name="method"
              value={m.id}
              checked={method === m.id}
              onChange={() => setMethod(m.id)}
              className="h-5 w-5 accent-[var(--color-accent)]"
            />
          </label>
        ))}
      </fieldset>
      <p className="mt-8 rounded-2xl bg-elevated p-5 text-sm leading-relaxed text-muted">
        <span className="font-medium text-fg">Modo demonstração.</span> O Cinez é um cinema fictício criado para portfólio:
        nenhum dado de pagamento é pedido e nenhuma cobrança acontece.
      </p>
    </CheckoutShell>
  )
}

function TicketTypes() {
  const { seats, meia, setMeia } = useBooking()
  const inteira = seats.length - meia
  const rows = [
    { label: 'Inteira', hint: 'Preço normal.', price: TICKET_PRICES.inteira, value: inteira, set: (v: number) => setMeia(seats.length - v) },
    { label: 'Meia-entrada', hint: 'Estudantes, professores, maiores de 60 e PCD. Documento na entrada.', price: TICKET_PRICES.meia, value: meia, set: setMeia },
  ]
  return (
    <section>
      <h2 className="eyebrow mb-1">
        Ingressos · {seats.length} {seats.length === 1 ? 'poltrona' : 'poltronas'}
      </h2>
      <ul className="divide-y divide-line border-b border-line">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-6 py-5">
            <div>
              <p className="font-medium">{r.label}</p>
              <p className="mt-0.5 max-w-sm text-sm text-muted">{r.hint}</p>
            </div>
            <div className="flex shrink-0 items-center gap-5">
              <span className="tabular-nums text-fg/80">{brl(r.price)}</span>
              <Stepper label={r.label} value={r.value} onChange={r.set} max={seats.length} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
