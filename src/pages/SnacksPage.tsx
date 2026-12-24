import { Suspense, lazy, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { SNACKS, getSnack, ticketPrices, type Snack, type SnackCategory } from '../data/catalog'
import { isIngressoSession } from '../data/ingresso'
import { cinemaById } from '../data/program'
import { BASE_URL } from '../lib/base'
import { snackStep } from '../lib/snacks'
import { brl } from '../lib/format'
import { CheckoutShell, PageLoader } from '../components/Checkout'
import { useCheckout } from '../lib/useCheckout'
import { prefersMap } from '../lib/viewMode'
import { SceneBoundary } from '../components/SceneBoundary'
import { Button, Stepper } from '../components/ui'
import { lineItems, totalOf, useBooking } from '../store/booking'
import type { SnackDisplay } from '../three/Popcorn'

const PopcornScene = lazy(() => import('../three/Popcorn'))
const CATEGORIES: SnackCategory[] = ['Pipoca', 'Combos', 'Bebidas', 'Extras']
const firstShown = (cart: Record<string, number>) => SNACKS.find((s) => s.size && cart[s.id])?.id

export default function SnacksPage() {
  const ctx = useCheckout({ restart: true })
  const navigate = useNavigate()
  const booking = useBooking()
  const { seats, snacks, setSnack } = booking
  const [shown, setShown] = useState(() => firstShown(snacks))
  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (seats.length === 0) return <Navigate to={`/compra/${ctx.session.id}/assentos`} replace />
  const photo = <img src={`${BASE_URL}pipoca.webp`} alt="Pipoca e refrigerante" className="relative size-full object-cover" />
  const cinema = cinemaById(ctx.session.cinemaId)
  const offer = snackStep(isIngressoSession(ctx.session.id), ctx.session.bomboniere ?? cinema?.bomboniere)
  if (offer === 'skip') return <Navigate to={`/compra/${ctx.session.id}/pagamento`} replace />
  const next = () => navigate(`/compra/${ctx.session.id}/pagamento`, { viewTransition: true })
  if (offer === 'counter') {
    return (
      <CheckoutShell
        step="bomboniere"
        film={ctx.film}
        session={ctx.session}
        title="Bomboniere"
        subtitle={cinema?.name ? `${cinema.name} tem bomboniere.` : 'Este cinema tem bomboniere.'}
        action={<Button size="lg" className="w-full" onClick={next}>Continuar <ArrowRight size={18} /></Button>}
      >
        <div className="awning" aria-hidden />
        <div className="h-60 sm:h-88">{photo}</div>
        <p className="mt-7 max-w-[34rem] text-lg leading-relaxed">O cardápio e o preço ficam no balcão do cinema. Aqui a compra não inclui pipoca nem bebida.</p>
        {cinema?.url && (
          <a href={cinema.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">
            Ver a página do cinema <ArrowUpRight size={17} />
          </a>
        )}
      </CheckoutShell>
    )
  }

  const popcornCount = SNACKS.filter((s) => s.size).reduce((n, s) => n + (snacks[s.id] ?? 0), 0)
  const shownSnack = shown ? getSnack(shown) : undefined
  const display: SnackDisplay = { size: shownSnack?.size ?? 'M', cups: shownSnack?.cups ?? 0 }
  const change = (s: Snack, v: number) => {
    setSnack(s.id, v)
    if (!s.size) return
    if (v > 0) setShown(s.id)
    else if (shown === s.id) setShown(firstShown({ ...snacks, [s.id]: 0 }))
  }

  return (
    <CheckoutShell
      step="bomboniere"
      film={ctx.film}
      session={ctx.session}
      title="Bomboniere"
      subtitle="Escolha o que vai com o filme. A entrega é na sua poltrona, antes dos trailers."
      action={<Button size="lg" className="w-full" onClick={next}>{Object.keys(snacks).length ? 'Continuar' : 'Pular esta etapa'} <ArrowRight size={18} /></Button>}
      bar={(
        <>
          <p className="paper-sheet tear-right flex-1 px-5 py-3"><span className="block text-sm text-muted">Total</span><span className="clock text-[2rem]">{brl(totalOf(lineItems(booking, ticketPrices(ctx.session))))}</span></p>
          <button type="button" onClick={next} className="paper-stub tear-left flex items-center gap-2 px-6 font-semibold">{Object.keys(snacks).length ? 'Continuar' : 'Pular'} <ArrowRight size={18} /></button>
        </>
      )}
    >
      <div className="awning" aria-hidden />
      <div className="snack-stage relative h-60 overflow-hidden sm:h-88">
        {prefersMap() ? photo : <SceneBoundary fallback={photo}>
          <Suspense fallback={null}><PopcornScene display={display} count={popcornCount} /></Suspense>
        </SceneBoundary>}
        {shownSnack && (
          <p key={shownSnack.id} className="headline enter pointer-events-none absolute bottom-0 left-0 bg-ink pt-2 pr-4 text-[1.7rem] sm:text-[2.1rem]">{snacks[shownSnack.id]} × {shownSnack.name}</p>
        )}
      </div>
      <div className="mt-10 grid gap-x-14 gap-y-10 xl:grid-cols-2">
        {CATEGORIES.map((category) => (
          <section key={category} aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="headline border-b-2 border-fg pb-2.5 text-[2.3rem]">{category}</h2>
            <ul>
              {SNACKS.filter((s) => s.category === category).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 border-b border-line py-4">
                  <div className="min-w-0">
                    <p className="text-lg leading-snug font-semibold">{s.name}</p>
                    <p className="text-pretty text-muted">{s.description}</p>
                    <p className="clock mt-1.5 text-[1.7rem]">{brl(s.price)}</p>
                  </div>
                  <Stepper label={s.name} value={snacks[s.id] ?? 0} onChange={(v) => change(s, v)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </CheckoutShell>
  )
}
