import { Suspense, lazy, useState } from 'react'
import { ArrowRight, Candy, CupSoda, Popcorn, Utensils } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { SNACKS, getSnack, type Snack, type SnackCategory } from '../data/catalog'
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
import { useBooking } from '../store/booking'
import type { SnackDisplay } from '../three/Popcorn'

const PopcornScene = lazy(() => import('../three/Popcorn'))
const CATEGORIES = { Pipoca: Popcorn, Combos: Utensils, Bebidas: CupSoda, Extras: Candy }
const firstShown = (cart: Record<string, number>) => SNACKS.find((s) => s.size && cart[s.id])?.id

export default function SnacksPage() {
  const ctx = useCheckout({ restart: true })
  const navigate = useNavigate()
  const { seats, snacks, setSnack } = useBooking()
  const [shown, setShown] = useState(() => firstShown(snacks))
  const [category, setCategory] = useState<SnackCategory>('Pipoca')
  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (seats.length === 0) return <Navigate to={`/compra/${ctx.session.id}/assentos`} replace />
  const photo = <img src={`${BASE_URL}pipoca.webp`} alt="Pipoca e refrigerante" className="size-full object-cover" />
  const cinema = cinemaById(ctx.session.cinemaId)
  const offer = snackStep(isIngressoSession(ctx.session.id), ctx.session.bomboniere ?? cinema?.bomboniere)
  if (offer === 'skip') return <Navigate to={`/compra/${ctx.session.id}/pagamento`} replace />
  if (offer === 'counter') {
    return (
      <CheckoutShell
        step="bomboniere"
        film={ctx.film}
        session={ctx.session}
        title="Bomboniere"
        subtitle={cinema?.name ? `${cinema.name} tem bomboniere.` : 'Este cinema tem bomboniere.'}
        action={
          <Button variant="accent" className="w-full" onClick={() => navigate(`/compra/${ctx.session.id}/pagamento`, { viewTransition: true })}>
            Continuar <ArrowRight size={16} />
          </Button>
        }
      >
        <div className="relative h-56 overflow-hidden rounded-3xl border border-line sm:h-72">
          {photo}
        </div>
        <p className="mt-6 max-w-lg leading-relaxed text-muted">
          O cardápio e o preço ficam no balcão do cinema. Aqui a compra não inclui pipoca nem bebida.
        </p>
        {cinema?.url && (
          <a href={cinema.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm text-accent hover:underline">
            Ver o cinema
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
      subtitle="Quer algo para acompanhar o filme? Entregamos na sua poltrona antes dos trailers."
      action={
        <Button variant="accent" className="w-full" onClick={() => navigate(`/compra/${ctx.session.id}/pagamento`, { viewTransition: true })}>
          {Object.keys(snacks).length ? 'Continuar' : 'Pular esta etapa'} <ArrowRight size={16} />
        </Button>
      }
    >
      <div className="relative h-56 overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_50%_60%,#643122,#26161a_65%,#1a1214)] sm:h-72">
        {prefersMap() ? photo : <SceneBoundary fallback={photo}>
          <Suspense fallback={photo}><PopcornScene display={display} count={popcornCount} /></Suspense>
        </SceneBoundary>}
        {shownSnack && (
          <span key={shownSnack.id} className="glass enter pointer-events-none absolute top-2 left-2 rounded-xl px-2 py-1 text-[.68rem] sm:top-4 sm:left-4 sm:px-3 sm:py-2 sm:text-xs font-medium">
            {shownSnack.name} · {snacks[shownSnack.id]}×
          </span>
        )}
      </div>
      <div role="group" aria-label="Categorias" className="mt-6 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
        {(Object.keys(CATEGORIES) as SnackCategory[]).map((name) => {
          const Icon = CATEGORIES[name]
          return (
            <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-medium text-muted hover:bg-raised aria-pressed:bg-accent/15 aria-pressed:text-accent sm:flex-row sm:gap-2 sm:text-sm">
              <Icon size={16} />{name}
            </button>
          )
        })}
      </div>
      <ul key={category} className="mt-2 divide-y divide-line">
        {SNACKS.filter((s) => s.category === category).map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-5">
            <div>
              <p className="font-medium">{s.name}</p>
              <p className="mt-0.5 text-sm text-muted">{s.description}</p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-2 sm:flex-row sm:gap-6">
              <span className="text-sm font-medium text-accent-soft tabular-nums">{brl(s.price)}</span>
              <Stepper label={s.name} value={snacks[s.id] ?? 0} onChange={(v) => change(s, v)} />
            </div>
          </li>
        ))}
      </ul>
    </CheckoutShell>
  )
}
