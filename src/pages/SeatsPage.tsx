import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { MAX_SEATS, TICKET_PRICES, nextDays, sessionsFor, type Film, type Session } from '../data/catalog'
import { brl, dayLabel, dayNumber, formatDuration, isPast } from '../lib/format'
import { AccountButton } from '../components/Account'
import { PageLoader, StepNav, useCheckout } from '../components/Checkout'
import { Poster } from '../components/Poster'
import { RatingBadge } from '../components/RatingBadge'
import { Button, Logo } from '../components/ui'
import { useBooking } from '../store/booking'
import { SEAT_BY_ID, occupiedSeats } from '../three/layout'
import { useScene } from '../three/sceneStore'

const Theater = lazy(() => import('../three/Theater'))

export default function SeatsPage() {
  const ctx = useCheckout()
  const navigate = useNavigate()
  const seats = useBooking((s) => s.seats)
  const toggleSeat = useBooking((s) => s.toggleSeat)
  const scene = useScene()
  const [toast, setToast] = useState<string | null>(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const toastTimer = useRef<number>(undefined)
  const sessionId = ctx.session?.id

  const occupied = useMemo(() => (sessionId ? occupiedSeats(sessionId) : new Set<string>()), [sessionId])

  useEffect(() => {
    useScene.getState().resetScene()
    useScene.getState().setPlaying(true)
    return () => {
      document.body.style.cursor = ''
    }
  }, [sessionId])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader label="Abrindo a sala…" />
  const { film, session } = ctx
  const { mode, focusSeat } = scene

  const flash = (msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }

  const onSeatClick = (id: string) => {
    if (scene.preview) return scene.focus(id)
    if (occupied.has(id)) return flash('Essa poltrona já foi vendida.')
    if (!seats.includes(id) && seats.length >= MAX_SEATS) return flash(`Máximo de ${MAX_SEATS} poltronas por compra.`)
    toggleSeat(id)
  }

  const seat = focusSeat ? SEAT_BY_ID.get(focusSeat) : null
  const inSeat = (mode === 'pov' || mode === 'focus') && seat

  return (
    <div className="fixed inset-0 bg-[#050404]">
      <Suspense fallback={<PageLoader label="Abrindo a sala…" />}>
        <Theater
          occupied={occupied}
          selected={seats}
          palette={film.palette}
          image={film.screen ?? film.poster}
          caption={`${film.title} · ${session.time}`}
          onSeatClick={onSeatClick}
        />
      </Suspense>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/90 via-black/60 to-transparent pb-10">
        <div className="pointer-events-auto mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 pt-4 sm:px-8">
          <Link viewTransition to="/" className="text-[0.78rem] text-fg" aria-label="Cinez, início">
            <Logo />
          </Link>
          <div className="flex items-center gap-5">
            <StepNav step="assentos" sessionId={session.id} dark />
            <AccountButton compact />
          </div>
        </div>
        <div className="pointer-events-auto mx-auto mt-4 flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-5 sm:px-8">
          <button onClick={() => setInfoOpen(true)} className="group flex items-center gap-3 text-left" aria-label={`Sobre o filme ${film.title}`}>
            <Poster film={film} bare className="w-9 rounded-md" />
            <span>
              <span className="block max-w-[260px] truncate text-sm font-medium">{film.title}</span>
              <span className="text-xs text-white/50 transition group-hover:text-accent">Sobre o filme ›</span>
            </span>
          </button>
          <SessionPicker film={film} session={session} onChange={(id) => navigate(`/compra/${id}/assentos`, { replace: true })} />
        </div>
      </header>

      {scene.preview && mode === 'overview' && (
        <p className="glass pointer-events-none absolute bottom-40 left-1/2 z-10 -translate-x-1/2 rounded-full border border-line px-4 py-2 text-xs text-white/75">
          Clique numa poltrona para ver a tela de lá
        </p>
      )}

      {inSeat && mode === 'pov' && (
        <p className="pointer-events-none absolute inset-x-0 top-36 z-10 text-center text-xs text-white/50">Arraste para olhar ao redor</p>
      )}

      {toast && (
        <div role="status" className="glass absolute top-44 left-1/2 z-20 -translate-x-1/2 rounded-full border border-line px-4 py-2 text-sm">
          {toast}
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/60 to-transparent pt-20 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {mode === 'overview' && (
          <div className="mx-auto mb-5 flex max-w-[1100px] flex-wrap items-center justify-center gap-2 px-5 sm:justify-between sm:px-8">
            <div className="glass flex items-center gap-4 rounded-full border border-line px-4 py-2 text-xs text-fg/80">
              <Legend className="bg-[#c4495a]" label="Disponível" />
              <Legend className="bg-[#2a2425]" label="Ocupada" />
              <Legend className="bg-accent" label="Sua" />
            </div>
            <div className="flex gap-2">
              <Toggle active={scene.showNumbers} onClick={scene.toggleNumbers} icon={<HashIcon />}>
                Numeração
              </Toggle>
              <Toggle active={scene.preview} onClick={() => scene.setPreview(!scene.preview)} icon={<EyeIcon />}>
                Vista da tela
              </Toggle>
            </div>
          </div>
        )}

        <div className="mx-auto flex max-w-[1100px] flex-col gap-4 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          {inSeat ? (
            <div className="flex items-center gap-4">
              <div
                className={`grid h-12 w-12 place-items-center rounded-2xl text-sm font-bold ${
                  seats.includes(seat.id) ? 'bg-accent text-ink' : 'bg-white/10 text-fg'
                }`}
              >
                {seat.id}
              </div>
              <div>
                <p className="font-medium">
                  Fila {seat.row} · Poltrona {seat.number}
                </p>
                <p className="text-sm text-white/55">
                  {seats.includes(seat.id) ? 'Sua poltrona' : occupied.has(seat.id) ? 'Ocupada' : 'Disponível'} · Reclinável de couro
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-12 flex-wrap items-center gap-2">
              {seats.length === 0 ? (
                <p className="text-sm text-white/60">Toque nas poltronas para marcar. Arraste para girar a sala.</p>
              ) : (
                <>
                  {seats.map((s) => (
                    <button
                      key={s}
                      onClick={() => scene.focus(s)}
                      className="rounded-lg bg-accent/15 px-2.5 py-1 text-sm font-semibold text-accent transition hover:bg-accent/25"
                      title="Sentar e ver em tela cheia"
                    >
                      {s}
                    </button>
                  ))}
                  <span className="ml-1 text-xs text-white/45">toque no código para sentar</span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            {inSeat ? (
              <>
                <Button variant="ghost" onClick={() => scene.setMode('overview')}>
                  Voltar para a sala
                </Button>
                {!occupied.has(seat.id) && (
                  <Button
                    variant={seats.includes(seat.id) ? 'ghost' : 'primary'}
                    onClick={() => {
                      if (!seats.includes(seat.id) && seats.length >= MAX_SEATS) return flash(`Máximo de ${MAX_SEATS} poltronas por compra.`)
                      toggleSeat(seat.id)
                    }}
                  >
                    {seats.includes(seat.id) ? 'Desmarcar' : 'Marcar esta poltrona'}
                  </Button>
                )}
              </>
            ) : (
              seats.length > 0 && (
                <span className="text-sm tabular-nums text-white/60">
                  {seats.length}× · a partir de {brl(seats.length * TICKET_PRICES.meia)}
                </span>
              )
            )}
            <Button variant="accent" disabled={seats.length === 0} onClick={() => navigate(`/compra/${session.id}/bomboniere`, { viewTransition: true })}>
              Continuar
            </Button>
          </div>
        </div>
      </div>

      <FilmInfo film={film} open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  )
}

function SessionPicker({ film, session, onChange }: { film: Film; session: Session; onChange: (id: string) => void }) {
  const days = nextDays(7).filter((d) => sessionsFor(film, d).some((s) => !isPast(s.date, s.time)))
  const times = sessionsFor(film, session.date)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative">
        <span className="sr-only">Dia</span>
        <select
          value={session.date}
          onChange={(e) => {
            const first = sessionsFor(film, e.target.value).find((s) => !isPast(s.date, s.time))
            if (first) onChange(first.id)
          }}
          className="glass h-9 appearance-none rounded-full border border-line pr-8 pl-4 text-sm text-fg outline-none focus:border-accent"
        >
          {days.map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)} {dayNumber(d)}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[0.6rem] text-white/60">▼</span>
      </label>
      <div className="glass flex rounded-full border border-line p-1" role="radiogroup" aria-label="Horário">
        {times.map((s) => {
          const active = s.id === session.id
          const past = isPast(s.date, s.time)
          return (
            <button
              key={s.id}
              role="radio"
              aria-checked={active}
              disabled={past}
              onClick={() => onChange(s.id)}
              className={`rounded-full px-3 py-1 text-sm tabular-nums transition disabled:opacity-25 ${
                active ? 'bg-fg text-ink' : 'text-fg/75 hover:text-fg'
              }`}
            >
              {s.time}
            </button>
          )
        })}
      </div>
      <span className="text-xs text-white/50">
        Sala {session.room} · {session.format}
      </span>
    </div>
  )
}

function FilmInfo({ film, open, onClose }: { film: Film; open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])

  return (
    <div className={`absolute inset-0 z-30 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside
        role="dialog"
        aria-label={`Sobre ${film.title}`}
        className={`absolute top-0 right-0 h-full w-full max-w-md overflow-y-auto border-l border-line bg-surface p-8 transition-transform duration-500 ease-apple ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <button onClick={onClose} aria-label="Fechar" className="absolute top-5 right-5 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-fg backdrop-blur-md hover:bg-black/70">
          ✕
        </button>
        {film.backdrop ? (
          <div className="-mx-8 -mt-8 mb-6 aspect-video overflow-hidden">
            <img src={film.backdrop} alt="" className="h-full w-full object-cover" />
          </div>
        ) : (
          <Poster film={film} className="w-40" />
        )}
        {film.logo ? (
          <img src={film.logo} alt={film.title} className="max-h-20 max-w-[70%] object-contain object-left" />
        ) : (
          <h2 className="headline mt-6 text-3xl">{film.title}</h2>
        )}
        {film.tagline && <p className="mt-2 text-fg/70">{film.tagline}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
          {film.rating && <RatingBadge rating={film.rating} />}
          {film.duration && <span>{formatDuration(film.duration)}</span>}
          {film.year && <span>· {film.year}</span>}
          {film.genres.length > 0 && <span>· {film.genres.join(', ')}</span>}
        </div>
        <p className="mt-6 leading-relaxed text-fg/85">{film.overview}</p>
        {film.director && (
          <p className="mt-6 text-sm">
            <span className="eyebrow mr-2">Direção</span>
            {film.director}
          </p>
        )}
        {film.cast.length > 0 && (
          <p className="mt-3 text-sm">
            <span className="eyebrow mr-2">Elenco</span>
            {film.cast.join(', ')}
          </p>
        )}
      </aside>
    </div>
  )
}

function Toggle({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-medium transition ${
        active ? 'border-accent bg-accent text-ink' : 'glass border-line text-fg/85 hover:border-white/30'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

const HashIcon = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16" />
  </svg>
)
const EyeIcon = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-[3px] ${className}`} />
      {label}
    </span>
  )
}
