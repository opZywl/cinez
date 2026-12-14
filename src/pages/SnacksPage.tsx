import { Suspense, lazy, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { SNACKS, getSnack, type Snack, type SnackCategory } from '../data/catalog'
import { brl } from '../lib/format'
import { CheckoutShell, PageLoader, useCheckout } from '../components/Checkout'
import { Button, Stepper } from '../components/ui'
import { useBooking } from '../store/booking'
import type { SnackDisplay } from '../three/Popcorn'

const PopcornScene = lazy(() => import('../three/Popcorn'))
const CATEGORIES: SnackCategory[] = ['Pipoca', 'Combos', 'Bebidas', 'Doces']
const DEFAULT_DISPLAY: SnackDisplay = { size: 'M', cups: 0 }

const displayOf = (s: Snack | undefined): SnackDisplay => (s?.size ? { size: s.size, cups: s.cups ?? 0 } : DEFAULT_DISPLAY)
const firstShown = (cart: Record<string, number>) => SNACKS.find((s) => s.size && cart[s.id])?.id ?? null

export default function SnacksPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const { seats, snacks, setSnack } = useBooking()
  const [shown, setShown] = useState<string | null>(() => firstShown(useBooking.getState().snacks))
  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader />
  if (seats.length === 0) return <Navigate to={`/compra/${ctx.session.id}/assentos`} replace />

  const popcornCount = SNACKS.filter((s) => s.size).reduce((n, s) => n + (snacks[s.id] ?? 0), 0)
  const hasAny = Object.keys(snacks).length > 0
  const shownSnack = shown ? getSnack(shown) : undefined

  const change = (s: Snack, v: number) => {
    const prev = snacks[s.id] ?? 0
    setSnack(s.id, v)
    if (!s.size) return
    if (v > prev) setShown(s.id)
    else if (v === 0 && shown === s.id) setShown(firstShown({ ...snacks, [s.id]: 0 }))
  }

  return (
    <CheckoutShell
      step="bomboniere"
      film={ctx.film}
      session={ctx.session}
      title="Bomboniere."
      subtitle="Quer pipoca? Escolha seus combos ou pule esta etapa. Entregamos na sua poltrona antes do trailer."
      action={
        <Button variant="accent" className="w-full" onClick={() => navigate(`/compra/${ctx.session.id}/pagamento`, { viewTransition: true })}>
          {hasAny ? 'Continuar' : 'Pular'}
        </Button>
      }
    >
      <div className="relative -mt-4 mb-6 h-72 overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_center,#2a1a10_0%,#0a0a0b_70%)] sm:h-80">
        <Suspense fallback={null}>
          <PopcornScene display={displayOf(shownSnack)} count={popcornCount} />
        </Suspense>
        <div key={shownSnack?.id ?? 'none'} className="pointer-events-none absolute bottom-4 left-5 animate-[fade-up_.5s_var(--ease-apple)_both] text-xs">
          {shownSnack ? (
            <>
              <span className="font-medium text-fg">{shownSnack.name}</span>
              <span className="text-white/45"> · {shownSnack.description}</span>
            </>
          ) : (
            <span className="text-white/45">Adicione uma pipoca ou um combo</span>
          )}
        </div>
      </div>

      {CATEGORIES.map((cat) => (
        <section key={cat} className="mt-10 first:mt-0">
          <h2 className="eyebrow">{cat}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {SNACKS.filter((s) => s.category === cat).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-6 py-5">
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="mt-0.5 text-sm text-muted">{s.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-6">
                  <span className="tabular-nums text-fg/80">{brl(s.price)}</span>
                  <Stepper
                    label={s.name}
                    value={snacks[s.id] ?? 0}
                    onChange={(v) => change(s, v)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </CheckoutShell>
  )
}
