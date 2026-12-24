import type { ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { stillOf, ticketPrices, type Film, type Session } from '../data/catalog'
import { cinemaById } from '../data/program'
import { STEPS, checkoutSteps, type StepSlug } from '../lib/checkoutSteps'
import { brl } from '../lib/format'
import { lineItems, totalOf, useBooking } from '../store/booking'
import { AccountButton } from './Account'
import { Logo, SeatMark } from './Brand'
import { PaperDetails } from './Paper'

const UNLIT = '[--mark-cushion:var(--color-raised)] [--mark-frame:var(--color-raised)]'

export function PageLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" data-light="off" className="page-loader fixed inset-0 grid place-items-center">
      <span className="sr-only">{label}</span>
      <span className="flex gap-2" aria-hidden>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <SeatMark key={i} up className="size-8 sm:size-10" />)}
      </span>
    </div>
  )
}

export function CheckoutHeader({ step, sessionId, steps = STEPS }: { step: StepSlug; sessionId: string; steps?: readonly { slug: StepSlug; label: string }[] }) {
  const index = steps.findIndex((s) => s.slug === step)
  return (
    <header data-light="off" className="sticky top-0 z-40" style={{ viewTransitionName: 'checkout-header' }}>
      <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:h-19 sm:px-8">
        <Link viewTransition to="/" aria-label="Cinez, início" className="justify-self-start">
          <Logo className="text-[1.75rem] sm:text-[2.05rem] [&>svg:last-child]:max-sm:hidden" />
        </Link>
        <ol className="flex items-center gap-3 sm:gap-7" aria-label="Etapas da compra">
          {steps.map((s, i) => {
            const label = (
              <>
                <SeatMark up className={`size-5 ${i > index ? UNLIT : ''}`} />
                <span className={`headline text-[1.6rem] ${i === index ? '' : 'max-md:sr-only'}`}>{s.label}</span>
              </>
            )
            return (
              <li key={s.slug}>
                {i < index ? (
                  <Link viewTransition to={`/compra/${sessionId}/${s.slug}`} className="flex min-h-11 items-center gap-2 text-muted decoration-2 underline-offset-6 hover:text-fg hover:underline">{label}</Link>
                ) : (
                  <span aria-current={i === index ? 'step' : undefined} className={`flex min-h-11 items-center gap-2 ${i === index ? 'text-fg' : 'text-subtle'}`}>{label}</span>
                )}
              </li>
            )
          })}
        </ol>
        <div className="justify-self-end"><AccountButton compact /></div>
      </div>
    </header>
  )
}

function Summary({ film, session, actionClass, children }: { film: Film; session: Session; actionClass: string; children: ReactNode }) {
  const state = useBooking()
  const items = lineItems(state, ticketPrices(session))
  const cinema = cinemaById(session.cinemaId)
  const still = stillOf(film)
  return (
    <aside id="resumo" aria-label="Resumo da compra" data-light="on" className="paper h-fit scroll-mt-24 bg-transparent! lg:sticky lg:top-26" style={{ viewTransitionName: 'order-ticket' }}>
      <div className="paper-sheet tear-bottom">
        {still && <img src={still} alt="" className="h-32 w-full object-cover object-[50%_18%]" />}
        <div className="px-6 pt-5 pb-6">
          <h2 className="headline text-[2.3rem] uppercase wrap-break-word">{film.title}</h2>
          <p className="mt-1.5 text-muted">{[cinema?.name, session.format].filter(Boolean).join(', ')}</p>
          <PaperDetails date={session.date} time={session.time} room={session.room} seats={state.seats} className="mt-5" />
        </div>
      </div>
      <div className="paper-sheet tear-top px-6 pt-6 pb-6">
        <ul className="space-y-2.5">
          {items.map((i) => (
            <li key={i.label} className="flex justify-between gap-3">
              <span>{i.qty} × {i.label}</span>
              <span className="tabular-nums">{brl(i.qty * i.unit)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-end justify-between border-t-2 border-fg pt-3.5">
          <span className="pb-0.5 font-semibold">Total</span>
          <span aria-live="polite" className="clock text-[2.7rem]">{brl(totalOf(items))}</span>
        </p>
        <div className={`mt-5 ${actionClass}`}>{children}</div>
        {session.buyUrl && (
          <a href={session.buyUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-1 text-sm underline decoration-2 underline-offset-4 hover:text-accent">
            Comprar de verdade no Ingresso.com <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </aside>
  )
}

export function CheckoutShell({ step, film, session, title, subtitle, children, action, bar }: {
  step: Exclude<StepSlug, 'assentos'>
  film: Film
  session: Session
  title: string
  subtitle: string
  children: ReactNode
  action: ReactNode
  bar?: ReactNode
}) {
  const steps = checkoutSteps(session)
  const index = steps.findIndex((item) => item.slug === step)
  const previous = steps[Math.max(0, index - 1)]
  return (
    <div data-light="on" className="min-h-dvh">
      <CheckoutHeader step={step} sessionId={session.id} steps={steps} />
      <main className="mx-auto max-w-[1280px] px-5 pt-7 pb-20 sm:px-8 sm:pt-10">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_23.5rem] xl:gap-x-24">
          <div className="min-w-0">
            <Link viewTransition to={`/compra/${session.id}/${previous.slug}`} className="inline-flex min-h-8 items-center gap-1.5 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">
              <ArrowLeft size={17} />{previous.label}
            </Link>
            <h1 className="headline mt-4 text-[clamp(3.4rem,8vw,7rem)]">{title}</h1>
            <p className="mt-3 max-w-[38rem] text-lg text-pretty text-muted">{subtitle}</p>
            <div className="mt-9">{children}</div>
          </div>
          <Summary film={film} session={session} actionClass={bar ? 'max-lg:hidden' : ''}>{action}</Summary>
        </div>
        {bar && <div className="paper sticky bottom-3 z-20 mt-6 flex lg:hidden">{bar}</div>}
      </main>
    </div>
  )
}
