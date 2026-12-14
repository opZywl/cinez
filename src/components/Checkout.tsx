import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { getSession, type Film, type Session } from '../data/catalog'
import { useFilm } from '../data/tmdb'
import { AccountButton } from './Account'
import { brl, formatDateShort } from '../lib/format'
import { lineItems, totalOf, useBooking } from '../store/booking'
import { Poster } from './Poster'
import { Logo } from './ui'

export const STEPS = [
  { slug: 'assentos', label: 'Poltronas' },
  { slug: 'bomboniere', label: 'Bomboniere' },
  { slug: 'pagamento', label: 'Pagamento' },
] as const
export type StepSlug = (typeof STEPS)[number]['slug']

export function useCheckout() {
  const { sessionId } = useParams()
  const session = getSession(sessionId)
  const film = useFilm(session?.filmId)
  const current = useBooking((s) => s.sessionId)
  const startSession = useBooking((s) => s.startSession)
  useEffect(() => {
    if (session && current !== session.id) startSession(session.id)
  }, [session, current, startSession])
  const status = !session || film.isError ? 'invalid' : film.data ? 'ready' : 'loading'
  return { session, film: film.data, status } as CheckoutContext
}

export type CheckoutContext =
  | { status: 'ready'; session: Session; film: Film }
  | { status: 'loading'; session?: Session; film?: Film }
  | { status: 'invalid'; session?: Session; film?: Film }

export function PageLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="fixed inset-0 grid place-items-center bg-black">
      <div className="flex flex-col items-center gap-4 text-sm text-white/50">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-accent" />
        {label}
      </div>
    </div>
  )
}

export function StepNav({ step, sessionId, dark = false }: { step: StepSlug; sessionId: string; dark?: boolean }) {
  const index = STEPS.findIndex((s) => s.slug === step)
  const hasSeats = useBooking((s) => s.seats.length > 0)
  return (
    <ol className="flex items-center gap-1 text-[0.78rem] sm:gap-2" aria-label="Etapas da compra">
      {STEPS.map((s, i) => {
        const done = i < index
        const active = i === index
        const reachable = i === 0 || hasSeats
        const cls = `rounded-full px-2.5 py-1 transition ${
          active ? 'bg-fg text-black' : done ? 'text-fg/80 hover:text-fg' : dark ? 'text-white/35' : 'text-subtle'
        }`
        return (
          <li key={s.slug} className="flex items-center gap-1 sm:gap-2">
            {done && reachable ? (
              <Link viewTransition to={`/compra/${sessionId}/${s.slug}`} className={cls}>
                {s.label}
              </Link>
            ) : (
              <span className={cls} aria-current={active ? 'step' : undefined}>
                <span className="sm:hidden">{active ? s.label : i + 1}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </span>
            )}
            {i < STEPS.length - 1 && <span className="text-white/15">—</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function Summary({ film, session, children }: { film: Film; session: Session; children?: ReactNode }) {
  const state = useBooking()
  const items = lineItems(state)
  return (
    <aside className="enter-1 h-fit rounded-3xl border border-line bg-surface p-6 md:sticky md:top-24" style={{ viewTransitionName: 'order-summary' }}>
      <div className="flex gap-4">
        <Poster film={film} bare className="w-16 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{film.title}</p>
          <p className="mt-1 text-sm text-muted">{formatDateShort(session.date)} · {session.time}</p>
          <p className="text-sm text-muted">
            Sala {session.room} · {session.format}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {state.seats.map((s) => (
          <span key={s} className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
            {s}
          </span>
        ))}
      </div>

      {items.length > 0 && (
        <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
          {items.map((i) => (
            <li key={i.label} className="flex justify-between gap-3">
              <span className="text-fg/80">
                {i.qty}× {i.label}
              </span>
              <span className="tabular-nums text-fg/80">{brl(i.qty * i.unit)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
        <span className="text-sm text-muted">Total</span>
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{brl(totalOf(items))}</span>
      </div>
      {children && <div className="mt-6">{children}</div>}
    </aside>
  )
}

export function CheckoutShell({ step, film, session, title, subtitle, children, action }: {
  step: StepSlug
  film: Film
  session: Session
  title: string
  subtitle?: string
  children: ReactNode
  action: ReactNode
}) {
  return (
    <div className="min-h-dvh bg-black">
      <header className="glass sticky top-0 z-40 border-b border-line" style={{ viewTransitionName: 'checkout-header' }}>
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link viewTransition to="/" className="text-[0.78rem] text-fg" aria-label="Cinez, início">
            <Logo />
          </Link>
          <div className="flex items-center gap-5">
            <StepNav step={step} sessionId={session.id} />
            <AccountButton compact />
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1120px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_340px] md:py-16">
        <div>
          <h1 className="headline enter text-4xl sm:text-5xl">{title}</h1>
          {subtitle && <p className="enter-1 mt-3 text-lg text-muted">{subtitle}</p>}
          <div className="enter-2 mt-10">{children}</div>
        </div>
        <Summary film={film} session={session}>
          {action}
        </Summary>
      </main>
    </div>
  )
}
