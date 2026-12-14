import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Armchair, ArrowRight, Box, ChevronDown, Eye, Grid3X3, Hash, Info, Minus, Plus, RotateCcw } from 'lucide-react'
import { MAX_SEATS, sessionLabel, sessionTag, ticketPrices, type Film, type Session } from '../data/catalog'
import { cinemaById, useFilmSessions } from '../data/program'
import { brl, dayLabel, dayNumber, isPast } from '../lib/format'
import { CheckoutHeader, PageLoader } from '../components/Checkout'
import { useCheckout } from '../lib/useCheckout'
import { FilmDetails } from '../components/FilmDetails'
import { Poster } from '../components/Poster'
import { SceneBoundary } from '../components/SceneBoundary'
import { Button } from '../components/ui'
import { useBooking } from '../store/booking'
import { ROWS, SEATS, SEAT_BY_ID, occupiedSeats } from '../three/layout'
import { useScene } from '../three/sceneStore'

const Theater = lazy(() => import('../three/Theater'))

export default function SeatsPage() {
  const ctx = useCheckout({ restart: true })
  const navigate = useNavigate()
  const seats = useBooking((s) => s.seats)
  const toggleSeat = useBooking((s) => s.toggleSeat)
  const scene = useScene()
  const [map, setMap] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const toastTimer = useRef<number>(undefined)
  const sessionId = ctx.session?.id
  const occupied = useMemo(() => (sessionId ? occupiedSeats(sessionId) : new Set<string>()), [sessionId])

  useEffect(() => {
    useScene.getState().resetScene()
    useScene.getState().setPlaying(true)
    return () => {
      window.clearTimeout(toastTimer.current)
      document.body.style.cursor = ''
    }
  }, [sessionId, map])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader label="Abrindo a sala…" />
  const { film, session } = ctx
  const cinema = cinemaById(session.cinemaId)

  const flash = (msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }

  const select = (id: string) => {
    if (occupied.has(id)) return flash('Essa poltrona já foi vendida.')
    if (!seats.includes(id) && seats.length >= MAX_SEATS) return flash(`Máximo de ${MAX_SEATS} poltronas por compra.`)
    toggleSeat(id)
  }

  const seat = !map && scene.focusSeat && (scene.mode === 'pov' || scene.mode === 'focus') ? SEAT_BY_ID.get(scene.focusSeat) : undefined
  const grid = <SeatMap seats={seats} occupied={occupied} onSelect={select} />
  return (
    <div className="flex h-dvh min-h-[570px] flex-col bg-ink">
      <CheckoutHeader step="assentos" sessionId={session.id} />
      <div className="relative z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 py-2 sm:px-8 sm:py-3">
          <button onClick={() => setInfoOpen(true)} className="group flex min-w-0 items-center gap-3 text-left" aria-label={`Sobre o filme ${film.title}`}>
            <Poster film={film} bare sizes="35px" className="hidden w-9 rounded-md sm:block" />
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="max-w-[54vw] truncate text-sm font-semibold sm:max-w-[250px] sm:text-base">{film.title}</span>
                <Info className="text-subtle group-hover:text-accent" size={14} />
              </span>
              <span className="block max-w-[80vw] truncate text-xs text-muted sm:max-w-[340px]">{[cinema?.name, sessionLabel(session)].filter(Boolean).join(' · ')}</span>
            </span>
          </button>
          <SessionPicker film={film} session={session} onChange={(id) => navigate(`/compra/${id}/assentos`, { replace: true })} />
          <button onClick={() => setMap(!map)} className="flex h-9 items-center gap-2 rounded-full border border-line bg-fg/5 px-3 text-xs font-medium hover:border-accent/60">
            {map ? <><Box size={15} />Sala 3D</> : <><Grid3X3 size={15} />Mapa</>}
          </button>
        </div>
      </div>

      <main aria-label="Escolha de poltronas" className="relative min-h-0 flex-1 overflow-hidden bg-[#080506]">
        {map ? grid : (
          <SceneBoundary fallback={grid} onFailure={() => setMap(true)}>
            <Suspense fallback={<PageLoader label="Abrindo a sala…" />}>
              <Theater
                occupied={occupied}
                selected={seats}
                palette={film.palette}
                image={film.screen ?? film.poster}
                caption={`${film.title} · ${session.time}`}
                onSeatClick={(id) => scene.preview ? scene.focus(id) : select(id)}
              />
            </Suspense>
            {!seat && (
              <div className="absolute top-3 right-3 flex gap-2 sm:top-5 sm:right-8">
                <button className="glass flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition hover:border-accent/60 aria-pressed:text-accent" aria-pressed={scene.showNumbers} onClick={scene.toggleNumbers}>
                  <Hash size={14} />Numeração
                </button>
                <button className="glass flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition hover:border-accent/60 aria-pressed:text-accent" aria-pressed={scene.preview} onClick={() => scene.setPreview(!scene.preview)}>
                  <Eye size={15} />Vista da tela
                </button>
              </div>
            )}
            {!seat && (
              <div className="glass absolute right-3 bottom-3 flex rounded-full border border-line p-0.5 sm:right-8 sm:bottom-5" role="group" aria-label="Câmera">
                <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10 disabled:opacity-40" aria-label="Afastar" disabled={scene.zoom >= 1.15} onClick={() => scene.setZoom(scene.zoom + 0.15)}>
                  <Minus size={15} />
                </button>
                <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10" aria-label="Centralizar sala" onClick={() => { scene.setZoom(1); scene.setMode('intro') }}>
                  <RotateCcw size={14} />
                </button>
                <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10 disabled:opacity-40" aria-label="Aproximar" disabled={scene.zoom <= 0.58} onClick={() => scene.setZoom(scene.zoom - 0.15)}>
                  <Plus size={15} />
                </button>
              </div>
            )}
            {(scene.preview || seat) && (
              <p className="glass pointer-events-none absolute bottom-16 left-1/2 md:bottom-3 w-max max-w-[95%] -translate-x-1/2 rounded-full border border-line px-4 py-2 text-center text-xs">
                {seat ? 'Arraste para olhar ao redor' : 'Toque em uma poltrona para ver a tela de lá'}
              </p>
            )}
          </SceneBoundary>
        )}
        {!map && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_54%,rgb(8_4_6/0.52)_100%)]" />}
        {toast && <p role="status" className="glass absolute top-16 left-1/2 z-20 w-max max-w-[95%] -translate-x-1/2 rounded-xl border border-line px-4 py-3 text-sm">{toast}</p>}
      </main>

      <div className="relative z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-4">
          {seat ? (
            <>
              <div className="flex items-center gap-3">
                <Armchair size={25} className="text-accent" />
                <div>
                  <p className="font-semibold">Fila {seat.row} · Poltrona {seat.number}</p>
                  <p className="text-xs text-muted">{seats.includes(seat.id) ? 'Selecionada' : occupied.has(seat.id) ? 'Ocupada' : 'Disponível'}</p>
                </div>
              </div>
              <div className="flex gap-2 max-sm:w-full">
                <Button className="max-sm:flex-1" variant="ghost" onClick={() => scene.setMode('overview')}>Voltar à sala</Button>
                {!occupied.has(seat.id) && <Button className="max-sm:flex-1" variant="accent" onClick={() => select(seat.id)}>{seats.includes(seat.id) ? 'Desmarcar' : 'Marcar'} {seat.id}</Button>}
              </div>
            </>
          ) : (
            <>
              <div className="flex gap-4 text-xs text-muted max-md:w-full max-md:justify-center">
                <Legend color="bg-[#c4495a]" label="Disponível" />
                <Legend color="bg-[#463d40]" label="Ocupada" />
                <Legend color="bg-accent" label="Sua" />
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-3 sm:gap-5">
                {!seats.length ? (
                  <p className="mr-auto text-xs text-muted sm:text-sm md:mr-0 md:ml-auto">Escolha até {MAX_SEATS} poltronas.</p>
                ) : (
                  <>
                    <div className="flex max-w-full gap-1.5 overflow-x-auto py-1 max-md:w-full">
                      {seats.map((s) => (
                        <button key={s} className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg bg-accent/10 px-2 text-sm font-semibold text-accent hover:bg-accent/20"
                          onClick={() => map ? select(s) : scene.focus(s)} aria-label={map ? `Remover ${s}` : `Ver da poltrona ${s}`}>
                          {map ? '×' : <Eye size={13} />}{s}
                        </button>
                      ))}
                    </div>
                    <div className="mr-auto text-xs text-muted md:mr-0">
                      A partir de <span className="block text-base font-semibold text-fg tabular-nums">{brl(seats.length * ticketPrices(session).meia)}</span>
                    </div>
                  </>
                )}
                <Button variant="accent" disabled={!seats.length} onClick={() => navigate(`/compra/${session.id}/bomboniere`, { viewTransition: true })}>Continuar <ArrowRight size={16} /></Button>
              </div>
            </>
          )}
        </div>
      </div>
      {infoOpen && <FilmDetails film={film} inRoom cinemaId={session.cinemaId} onClose={() => setInfoOpen(false)} />}
    </div>
  )
}

function SessionPicker({ film, session, onChange }: { film: Film; session: Session; onChange: (id: string) => void }) {
  const program = useFilmSessions(film, session.cinemaId)
  const day = program.dayOf(session)
  const days = program.days.includes(day) ? program.days : [...program.days, day].sort()
  return (
    <div className="flex min-w-0 items-center gap-2 max-lg:order-last max-lg:w-full max-lg:justify-center">
      <label className="relative">
        <span className="sr-only">Dia</span>
        <select
          value={day}
          onChange={(e) => {
            const first = program.on(e.target.value).find((s) => !isPast(s.date, s.time))
            if (first) onChange(first.id)
          }}
          className="h-9 appearance-none rounded-lg border border-line bg-elevated pr-6 pl-2 text-xs focus:border-accent sm:pr-8 sm:pl-4 sm:text-sm"
        >
          {days.map((d) => <option key={d} value={d}>{dayLabel(d)} {dayNumber(d)}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-muted" />
      </label>
      <div className="flex min-w-0 gap-1 overflow-x-auto p-1 text-xs tabular-nums sm:text-sm" role="group" aria-label="Horário">
        {program.on(day).map((s) => (
          <button key={s.id} aria-pressed={s.id === session.id} disabled={isPast(s.date, s.time)} onClick={() => onChange(s.id)} title={sessionLabel(s)}
            aria-label={`${s.time}, ${sessionLabel(s)}`}
            className="flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-muted transition hover:bg-raised disabled:opacity-35 aria-pressed:bg-accent/15 aria-pressed:font-semibold aria-pressed:text-accent sm:px-3">
            {s.time}<span className="text-[9.5px] font-semibold tracking-wide opacity-65">{sessionTag(s)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="flex items-center gap-1.5"><span className={`size-3 rounded-[4px] ring-1 ring-fg/15 ${color}`} />{label}</span>
}

function SeatMap({ seats, occupied, onSelect }: { seats: string[]; occupied: Set<string>; onSelect: (seat: string) => void }) {
  return (
    <div className="lamp absolute inset-0 overflow-auto p-2 sm:p-4">
      <div className="mx-auto grid min-h-full max-w-[min(96vw,70dvh)] content-center gap-0.5 sm:gap-1">
        <div className="eyebrow mx-auto mb-4 w-4/5 rounded-[50%] border-t-2 border-accent/60 pt-2 text-center">Tela</div>
        {ROWS.map((row) => (
          <div key={row} className="flex items-center justify-center gap-0.5 sm:gap-1">
            <span className="w-3 text-center text-[10px] text-muted sm:w-5">{row}</span>
            {SEATS.filter((s) => s.row === row).map(({ id, number }) => (
              <button key={id} disabled={occupied.has(id)} aria-label={`Poltrona ${id}`} aria-pressed={seats.includes(id)} onClick={() => onSelect(id)}
                className={`aspect-square max-w-[min(38px,5.5dvh)] flex-1 rounded-[25%] border-b-2 border-black/30 bg-velvet text-[10px] font-medium hover:bg-velvet-soft disabled:bg-raised disabled:text-subtle aria-pressed:bg-accent aria-pressed:text-ink sm:text-xs ${number === 6 ? 'mr-[4%]' : ''}`}>
                {number}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
