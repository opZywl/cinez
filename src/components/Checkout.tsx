import type { ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, Check, Film as FilmIcon, Ticket } from 'lucide-react'
import { Link } from 'react-router'
import { sessionLabel, ticketPrices, type Film, type Session } from '../data/catalog'
import { isIngressoSession } from '../data/ingresso'
import { cinemaById } from '../data/program'
import { snackStep } from '../lib/snacks'
import { AccountButton } from './Account'
import { brl, formatDateShort } from '../lib/format'
import { lineItems, totalOf, useBooking } from '../store/booking'
import { Poster } from './Poster'
import { Logo } from './ui'

const STEPS = [
  { slug: 'assentos', label: 'Poltronas' },
  { slug: 'bomboniere', label: 'Bomboniere' },
  { slug: 'pagamento', label: 'Pagamento' },
] as const
type StepSlug = (typeof STEPS)[number]['slug']

export function checkoutSteps(session: Pick<Session, 'id' | 'cinemaId' | 'bomboniere'>) {
  const hide = snackStep(isIngressoSession(session.id), session.bomboniere ?? cinemaById(session.cinemaId)?.bomboniere) === 'skip'
  return hide ? STEPS.filter((step) => step.slug !== 'bomboniere') : [...STEPS]
}

export function PageLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className="lamp fixed inset-0 grid place-items-center bg-ink">
      <div className="flex flex-col items-center gap-4 text-sm text-muted">
        <FilmIcon className="animate-pulse text-accent" size={32} />
        {label}
      </div>
    </div>
  )
}

export function CheckoutHeader({ step, sessionId, steps = STEPS }: { step: StepSlug; sessionId: string; steps?: readonly { slug: StepSlug; label: string }[] }) {
  const index = steps.findIndex((s) => s.slug === step)
  return (
    <header className="glass sticky top-0 z-40 border-b border-line" style={{ viewTransitionName: 'checkout-header' }}>
      <div className="mx-auto flex h-14 max-w-[1344px] items-center justify-between px-3 sm:h-[70px] sm:px-8">
        <Link viewTransition to="/" className="flex" aria-label="Cinez, início"><Logo className="text-xl sm:text-[1.65rem]" /></Link>
        <ol className="flex items-center gap-1.5 text-xs font-medium sm:gap-3 sm:text-sm" aria-label="Etapas da compra">
          {steps.map((s, i) => {
            const done = i < index
            const active = i === index
            const label = (
              <>
                <span className={`grid size-5 place-items-center rounded-full text-xs sm:size-6 ${active ? 'bg-accent font-bold text-ink' : done ? 'bg-accent/15 text-accent' : 'border border-line'}`}>
                  {done ? <Check size={13} /> : i + 1}
                </span>
                <span className={active ? '' : 'max-md:sr-only'}>{s.label}</span>
              </>
            )
            return (
              <li key={s.slug} className="flex items-center gap-1 sm:gap-3">
                {done ? (
                  <Link viewTransition to={`/compra/${sessionId}/${s.slug}`} className="flex items-center gap-2 text-muted hover:text-accent">{label}</Link>
                ) : (
                  <span aria-current={active ? 'step' : undefined} className={`flex items-center gap-1 sm:gap-2 ${active ? 'text-accent' : 'text-subtle'}`}>{label}</span>
                )}
                {i < steps.length - 1 && <span className="h-px w-2 bg-line sm:w-7" />}
              </li>
            )
          })}
        </ol>
        <AccountButton compact />
      </div>
    </header>
  )
}

function Summary({ film, session, children }: { film: Film; session: Session; children: ReactNode }) {
  const state = useBooking()
  const items = lineItems(state, ticketPrices(session))
  const cinema = cinemaById(session.cinemaId)
  return (
    <aside id="resumo" className="panel enter-1 h-fit scroll-mt-24 p-5 sm:p-7 lg:sticky lg:top-28" style={{ viewTransitionName: 'order-summary' }}>
      <h2 className="eyebrow flex items-center gap-2"><Ticket size={17} />Resumo da sessão</h2>
      <div className="mt-6 flex items-start gap-4">
        <Poster film={film} bare sizes="80px" className="w-20 shrink-0 rounded-lg shadow-lg" />
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-semibold tracking-tight">{film.title}</h3>
          {cinema && <p className="mt-2 text-sm font-medium text-fg/85">{cinema.name}</p>}
          <p className={`${cinema ? '' : 'mt-2 '}text-sm text-muted`}>{formatDateShort(session.date)} · {session.time}</p>
          <p className="text-sm text-muted">{sessionLabel(session)}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {state.seats.map((s) => <span key={s} className="rounded-md bg-accent/10 px-2 py-1 text-xs font-semibold text-accent">{s}</span>)}
          </div>
        </div>
      </div>
      <ul className="mt-6 space-y-3 border-t border-dashed border-fg/15 pt-5 text-sm text-muted">
        {items.map((i) => (
          <li key={i.label} className="flex justify-between gap-3">
            <span>{i.qty} × {i.label}</span>
            <span className="tabular-nums">{brl(i.qty * i.unit)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
        <span className="font-medium">Total</span>
        <span aria-live="polite" className="text-2xl font-semibold tracking-tight text-accent-soft tabular-nums">{brl(totalOf(items))}</span>
      </div>
      <div className="mt-6">{children}</div>
      {session.buyUrl && (
        <a href={session.buyUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-1 text-xs text-muted transition hover:text-accent">
          Comprar de verdade no Ingresso.com <ArrowUpRight size={13} />
        </a>
      )}
    </aside>
  )
}

export function CheckoutShell({ step, film, session, title, subtitle, children, action }: {
  step: Exclude<StepSlug, 'assentos'>
  film: Film
  session: Session
  title: string
  subtitle: string
  children: ReactNode
  action: ReactNode
}) {
  const steps = checkoutSteps(session)
  const index = steps.findIndex((item) => item.slug === step)
  const previous = steps[Math.max(0, index - 1)]
  return (
    <div className="lamp min-h-dvh">
      <CheckoutHeader step={step} sessionId={session.id} steps={steps} />
      <main className="mx-auto max-w-[1160px] px-5 pt-7 pb-16 sm:px-8 md:pt-10">
        <Link viewTransition to={`/compra/${session.id}/${previous.slug}`} className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent">
          <ArrowLeft size={15} />{previous.label}
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_358px] lg:gap-14 xl:gap-20">
          <div className="min-w-0">
            <h1 className="headline enter text-4xl sm:text-5xl">{title}</h1>
            <p className="enter-1 mt-3 max-w-lg text-muted">{subtitle}</p>
            <div className="enter-2 mt-8">{children}</div>
          </div>
          <Summary film={film} session={session}>{action}</Summary>
        </div>
      </main>
    </div>
  )
}
