import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Armchair, ArrowRight, ArrowUpRight, Box, ChevronDown, Eye, Grid3X3, Hash, Info, LoaderCircle, Minus, Plus, RefreshCw, RotateCcw, TriangleAlert } from 'lucide-react'
import { MAX_SEATS, sessionLabel, sessionTag, ticketPrices, type Film, type Session } from '../data/catalog'
import { fetchIngressoSeats, isIngressoSession, onSeatsUpdate, takenSeats, useIngressoSeats, useIngressoSession } from '../data/ingresso'
import { cinemaById, useFilmSessions } from '../data/program'
import { needsConfirmation, seatKindLabel } from '../data/seats'
import { brl, dayLabel, dayNumber, isPast } from '../lib/format'
import { CheckoutHeader, PageLoader } from '../components/Checkout'
import { checkoutSteps } from '../lib/checkoutSteps'
import { useCheckout } from '../lib/useCheckout'
import { prefersMap, rememberView } from '../lib/viewMode'
import { FilmDetails } from '../components/FilmDetails'
import { Poster } from '../components/Poster'
import { SceneBoundary } from '../components/SceneBoundary'
import { Scroller } from '../components/Scroller'
import { SeatLegend, SeatMap, SeatNotice } from '../components/SeatMap'
import { Button } from '../components/ui'
import { BestSeats } from '../components/BestSeats'
import { useBooking } from '../store/booking'
import { DEMO_LAYOUT, layoutFor, occupiedSeats, type Layout, type SeatInfo } from '../three/layout'
import { roomMood } from '../three/roomMood'
import { snackStep } from '../lib/snacks'
import { useScene } from '../three/sceneStore'

const Theater = lazy(() => import('../three/Theater'))

const NONE = new Set<string>()

interface Toast {
  text: string
  ms: number
}
const names = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

const lostMessage = (ids: string[]) =>
  ids.length === 1
    ? `A poltrona ${ids[0]} não está mais disponível. Escolha outra.`
    : `As poltronas ${names.format(ids)} não estão mais disponíveis. Escolha outras.`

interface Room {
  layout: Layout
  occupied: Set<string>
  blocked: Set<string>
  max: number
  free: number
}

type RoomState = { status: 'ready'; room: Room } | { status: 'loading' | 'error' | 'unavailable' }

function useRoom(sessionId: string | undefined) {
  const real = isIngressoSession(sessionId)
  const query = useIngressoSeats(real ? sessionId : undefined)
  const data = query.data
  const layout = useMemo(() => (data?.seatSelection ? layoutFor(data) : undefined), [data])
  const seats = data?.seats
  const marks = useMemo(() => {
    const occupied = new Set<string>()
    const blocked = new Set<string>()
    for (const s of seats ?? []) {
      if (s.status === 'ocupado') occupied.add(s.id)
      else if (s.status === 'bloqueado') blocked.add(s.id)
    }
    return { occupied, blocked }
  }, [seats])
  const demo = useMemo(() => (sessionId && !real ? occupiedSeats(sessionId) : NONE), [sessionId, real])

  let state: RoomState
  if (!sessionId) state = { status: 'loading' }
  else if (!real) {
    state = { status: 'ready', room: { layout: DEMO_LAYOUT, occupied: demo, blocked: NONE, max: MAX_SEATS, free: DEMO_LAYOUT.seats.length - demo.size } }
  } else if (data && !data.seatSelection) state = { status: 'unavailable' }
  else if (data && layout) {
    const free = layout.seats.length - marks.occupied.size - marks.blocked.size
    state = { status: 'ready', room: { layout, ...marks, max: data.maxTickets, free } }
  } else if (query.isError) state = { status: 'error' }
  else state = { status: 'loading' }
  return { state, real, data, query }
}

const outline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-fg/20 bg-fg/5 px-6 text-sm font-semibold transition hover:border-fg/40 hover:bg-fg/10'

function AgeNotice({ rating, onCancel, onConfirm }: { rating?: string; onCancel: () => void; onConfirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (rating && !el.open) el.showModal()
    if (!rating && el.open) el.close()
  }, [rating])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="age-title"
      onClose={onCancel}
      className="m-auto w-[min(92%,420px)] rounded-3xl border border-line bg-surface p-6 text-fg shadow-2xl backdrop:bg-black/70"
    >
      {rating && (
        <>
          <h2 id="age-title" className="text-lg font-semibold">Classificação {rating}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Este filme não é recomendado para menores de {rating} anos.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => dialog.current?.close()}>Voltar</Button>
            <Button variant="accent" size="sm" onClick={onConfirm}>Continuar</Button>
          </div>
        </>
      )}
    </dialog>
  )
}

export default function SeatsPage() {
  const ctx = useCheckout({ restart: true })
  const navigate = useNavigate()
  const location = useLocation()
  const seats = useBooking((s) => s.seats)
  const toggleSeat = useBooking((s) => s.toggleSeat)
  const removeSeats = useBooking((s) => s.removeSeats)
  const scene = useScene()
  const notice = (location.state as { lost?: string[] } | null)?.lost
  const [flat, setFlat] = useState(prefersMap)
  const changeView = (map: boolean) => {
    setFlat(map)
    rememberView(map)
  }
  const [toast, setToast] = useState<Toast | null>(() => (notice?.length ? { text: lostMessage(notice), ms: 5000 } : null))
  const [infoOpen, setInfoOpen] = useState(false)
  const [pending, setPending] = useState<SeatInfo | null>(null)
  const [checking, setChecking] = useState(false)
  const [askAge, setAskAge] = useState(false)
  const sessionId = ctx.session?.id
  const watched = useIngressoSession(ctx.status === 'ready' && isIngressoSession(ctx.session.id) ? ctx.session.id : undefined, { watch: true })
  const { state, real, query } = useRoom(sessionId)
  const layoutKey = state.status === 'ready' ? state.room.layout.key : state.status
  const ready = ctx.status === 'ready'

  const flash = useCallback((text: string, ms = 2600) => setToast({ text, ms }), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.ms)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (notice) navigate(location.pathname, { replace: true, state: null })
  }, [notice, navigate, location.pathname])

  useEffect(() => {
    useScene.getState().resetScene()
    useScene.getState().setPlaying(true)
    return () => {
      document.body.style.cursor = ''
    }
  }, [sessionId, flat, layoutKey])

  useEffect(() => {
    if (!ready || !real || !sessionId) return
    return onSeatsUpdate(sessionId, (map) => {
      const lost = takenSeats(map, useBooking.getState().seats)
      if (!lost.length) return
      removeSeats(lost)
      flash(lostMessage(lost), 5000)
    })
  }, [ready, real, sessionId, removeSeats, flash])

  if (ctx.status === 'invalid') return <Navigate to="/" replace />
  if (ctx.status === 'loading') return <PageLoader label="Abrindo a sala…" />
  const { film, session } = ctx
  const mood = roomMood(session.tags)
  const cinema = cinemaById(session.cinemaId)
  const room = state.status === 'ready' ? state.room : null

  const select = (seat: SeatInfo, confirmed = false) => {
    if (!room || checking) return
    if (seats.includes(seat.id)) {
      toggleSeat(seat.id, room.max)
      return
    }
    if (room.occupied.has(seat.id)) return flash('Essa poltrona já está ocupada.')
    if (room.blocked.has(seat.id)) return flash('Essa poltrona não está à venda.')
    if (seats.length >= room.max) return flash(`Máximo de ${room.max} poltronas por compra.`)
    if (!confirmed && needsConfirmation(seat.kind)) return setPending(seat)
    toggleSeat(seat.id, room.max)
  }

  const proceed = async (clearedAge = false) => {
    if (checking || !seats.length) return
    if (film.rating && film.rating !== 'L' && !clearedAge) {
      setAskAge(true)
      return
    }
    setAskAge(false)
    const next = snackStep(real, session.bomboniere ?? cinemaById(session.cinemaId)?.bomboniere) === 'skip' ? 'pagamento' : 'bomboniere'
    const go = () => navigate(`/compra/${session.id}/${next}`, { viewTransition: true })
    if (!real) return go()
    setChecking(true)
    try {
      const fresh = await fetchIngressoSeats(session.id)
      if (useBooking.getState().sessionId !== session.id) return
      const lost = takenSeats(fresh, seats)
      if (lost.length) {
        removeSeats(lost)
        flash(lostMessage(lost), 5000)
        return
      }
      go()
    } catch {
      flash('Não conseguimos confirmar as poltronas com o Ingresso.com. Tente de novo.', 4000)
    } finally {
      setChecking(false)
    }
  }

  const asking = pending && room?.layout.byId.get(pending.id) === pending ? pending : null
  const focus = !flat && room && scene.focusSeat && (scene.mode === 'pov' || scene.mode === 'focus') ? room.layout.byId.get(scene.focusSeat) : undefined
  const buy = session.buyUrl ? (
    <a href={session.buyUrl} target="_blank" rel="noreferrer" className={outline}>
      Comprar no Ingresso.com <ArrowUpRight size={15} />
    </a>
  ) : null
  const loading = (
    <RoomMessage icon={<LoaderCircle className="animate-spin" size={26} />} title="Abrindo a sala…">
      {real ? 'Buscando o mapa de poltronas no Ingresso.com.' : 'Preparando a sala de demonstração.'}
    </RoomMessage>
  )
  const mapView = room && <SeatMap layout={room.layout} occupied={room.occupied} blocked={room.blocked} selected={seats} mood={mood} onSelect={select} />

  let stage: ReactNode
  if (!room) {
    if (state.status === 'error') {
      stage = (
        <RoomMessage
          icon={<TriangleAlert size={26} />}
          title="Não conseguimos abrir o mapa da sala"
          actions={<><Button variant="accent" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCw size={15} className={query.isFetching ? 'animate-spin' : ''} />Tentar de novo</Button>{buy}</>}
        >
          O Ingresso.com não respondeu agora. Tente de novo em instantes.
        </RoomMessage>
      )
    } else if (state.status === 'unavailable') {
      stage = (
        <RoomMessage icon={<Armchair size={26} />} title="Sessão sem lugar marcado" actions={buy}>
          Esta sessão não tem escolha de poltronas. A compra é feita direto no Ingresso.com.
        </RoomMessage>
      )
    } else stage = loading
  } else if (flat) stage = mapView
  else {
    stage = (
      <SceneBoundary fallback={mapView} onFailure={() => changeView(true)}>
        <Suspense fallback={loading}>
          <Theater
            key={room.layout.key}
            layout={room.layout}
            occupied={room.occupied}
            blocked={room.blocked}
            selected={seats}
            palette={film.palette}
            image={film.screen ?? film.poster}
            trailer={film.trailer}
            mood={mood}
            caption={`${film.title} · ${session.time}`}
            onSeatClick={(id) => {
              const seat = room.layout.byId.get(id)
              if (!seat) return
              if (scene.preview) scene.focus(id)
              else select(seat)
            }}
          />
        </Suspense>
        {!focus && (
          <div className="absolute top-3 right-3 flex gap-2 sm:top-5 sm:right-8">
            <button className="glass flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition hover:border-accent/60 aria-pressed:text-accent" aria-pressed={scene.showNumbers} onClick={scene.toggleNumbers}>
              <Hash size={14} />Numeração
            </button>
            <button className="glass flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition hover:border-accent/60 aria-pressed:text-accent" aria-pressed={scene.preview} onClick={() => scene.setPreview(!scene.preview)}>
              <Eye size={15} />Vista da tela
            </button>
          </div>
        )}
        {!focus && (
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
        {(scene.preview || focus) && (
          <p className="glass pointer-events-none absolute bottom-16 left-1/2 w-max max-w-[95%] -translate-x-1/2 rounded-full border border-line px-4 py-2 text-center text-xs md:bottom-3">
            {focus ? 'Arraste para olhar ao redor' : 'Toque em uma poltrona para ver a tela de lá'}
          </p>
        )}
      </SceneBoundary>
    )
  }

  const liveSession = watched.data?.session
  const roomChanged = !!liveSession && String(liveSession.room) !== String(session.room)
  const timeChanged = !!liveSession && liveSession.time !== session.time
  const sessionGone = !!liveSession?.soldOut
  const soldOut = sessionGone || (!!room && room.free === 0 && !seats.length)
  return (
    <div className="flex h-dvh min-h-[570px] flex-col bg-ink">
      <CheckoutHeader step="assentos" sessionId={session.id} steps={checkoutSteps(session)} />
      <div className="relative z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 py-2 sm:px-8 sm:py-3">
          <button onClick={() => setInfoOpen(true)} className="group flex min-w-0 items-center gap-3 text-left max-sm:max-w-[calc(100%-8rem)]" aria-label={`Sobre o filme ${film.title}`}>
            <Poster film={film} bare sizes="35px" className="hidden w-9 rounded-md sm:block" />
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="max-w-[54vw] truncate text-sm font-semibold sm:max-w-[250px] sm:text-base">{film.title}</span>
                <Info className="text-subtle group-hover:text-accent" size={14} />
              </span>
              <span className="block max-w-[80vw] truncate text-xs text-muted sm:max-w-[340px]">{[cinema?.name, sessionLabel(session)].filter(Boolean).join(' · ')}</span>
            </span>
          </button>
          <SessionPicker film={film} session={session} onChange={(id) => !checking && navigate(`/compra/${id}/assentos`, { replace: true })} />
          {(sessionGone || roomChanged || timeChanged) && (
            <p role="status" className="basis-full text-sm text-amber-100">
              {sessionGone && 'Esta sessão esgotou. '}
              {roomChanged && `A sala agora é ${liveSession.room}. `}
              {timeChanged && `O horário agora é ${liveSession.time}.`}
            </p>
          )}
          <button onClick={() => changeView(!flat)} disabled={!room} className="flex h-9 items-center gap-2 rounded-full border border-line bg-fg/5 px-3 text-xs font-medium transition hover:border-accent/60 disabled:opacity-40">
            {flat ? <><Box size={15} />Sala 3D</> : <><Grid3X3 size={15} />Mapa</>}
          </button>
        </div>
      </div>

      <main aria-label="Escolha de poltronas" className="relative min-h-0 flex-1 overflow-hidden bg-[#080506]">
        {stage}
        {room && !flat && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_54%,rgb(8_4_6/0.52)_100%)]" />}
        {real && room && !focus && query.data && <LiveBadge failed={query.isRefetchError} updatedAt={Date.parse(query.data.updatedAt)} />}
        {toast && <p role="status" className="glass absolute top-16 left-1/2 z-20 w-max max-w-[92%] -translate-x-1/2 rounded-xl border border-line px-4 py-3 text-center text-sm">{toast.text}</p>}
      </main>

      <div className="relative z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-x-5 gap-y-2.5 px-4 py-3 sm:px-8 sm:py-4">
          {focus && room ? (
            <FocusBar seat={focus} room={room} mine={seats.includes(focus.id)} onBack={() => scene.setMode('overview')} onToggle={() => select(focus)} />
          ) : (
            <>
              <div className="min-w-0 max-lg:w-full lg:flex-1">{room && <SeatLegend layout={room.layout} blocked={room.blocked.size > 0} mood={mood} />}</div>
              <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 max-lg:w-full sm:gap-5">
                {room && !soldOut && <div className="mr-auto"><BestSeats room={room} disabled={checking} /></div>}
                {soldOut && <p className="mr-auto text-xs text-muted sm:text-sm">Sessão esgotada. Escolha outro horário.</p>}
                {!!seats.length && (
                  <>
                    <Scroller label="Poltronas escolhidas" arrows={false} fade={16} className="max-w-full max-lg:order-first max-lg:w-full lg:max-w-[240px]" contentClassName="gap-1.5 py-1">
                      {seats.map((s) => (
                        <button
                          key={s}
                          className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg bg-accent/10 px-2 text-sm font-semibold text-accent hover:bg-accent/20"
                          onClick={() => {
                            const seat = room?.layout.byId.get(s)
                            if (!seat) return
                            if (flat) select(seat)
                            else scene.focus(s)
                          }}
                          aria-label={flat ? `Remover ${s}` : `Ver da poltrona ${s}`}
                        >
                          {flat ? '×' : <Eye size={13} />}{s}
                        </button>
                      ))}
                    </Scroller>
                    <div className="mr-auto text-xs text-muted md:mr-0">
                      A partir de <span className="block text-base font-semibold text-fg tabular-nums">{brl(seats.length * ticketPrices(session).meia)}</span>
                      {session.price ? <span className="mt-0.5 block">Inteira {brl(ticketPrices(session).inteira)} · meia {brl(ticketPrices(session).meia)}</span> : null}
                    </div>
                  </>
                )}
                <Button variant="accent" className="max-sm:px-3" disabled={!seats.length || checking || !room} onClick={() => proceed()}>
                  {checking ? <><LoaderCircle size={16} className="animate-spin" />Confirmando…</> : <>Continuar <ArrowRight size={16} /></>}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
      <AgeNotice rating={askAge ? film.rating : undefined} onCancel={() => setAskAge(false)} onConfirm={() => proceed(true)} />
      <SeatNotice
        seat={asking}
        onCancel={() => setPending(null)}
        onConfirm={(seat) => {
          setPending(null)
          select(seat, true)
        }}
      />
      {infoOpen && <FilmDetails film={film} inRoom cinemaId={session.cinemaId} onClose={() => setInfoOpen(false)} />}
    </div>
  )
}

function RoomMessage({ icon, title, children, actions }: { icon: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div role="status" className="lamp absolute inset-0 grid place-items-center overflow-y-auto p-6">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-line bg-surface text-accent">{icon}</span>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {children && <p className="text-sm leading-relaxed text-muted">{children}</p>}
        {actions && <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>}
      </div>
    </div>
  )
}

function LiveBadge({ failed, updatedAt }: { failed: boolean; updatedAt: number }) {
  const time = new Date(updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return (
    <p
      className="glass pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs sm:top-5 sm:left-8"
      title={`Ocupação das poltronas direto do Ingresso.com, atualizada a cada 15 segundos. Última atualização às ${time}.`}
    >
      <span className="relative flex size-2">
        {!failed && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/70" />}
        <span className={`relative inline-flex size-2 rounded-full ${failed ? 'bg-amber-400' : 'bg-emerald-400'}`} />
      </span>
      {failed ? 'Reconectando…' : 'Ao vivo'}
      <span className="text-muted max-sm:hidden">· atualizado às {time}</span>
    </p>
  )
}

function FocusBar({ seat, room, mine, onBack, onToggle }: { seat: SeatInfo; room: Room; mine: boolean; onBack: () => void; onToggle: () => void }) {
  const taken = room.occupied.has(seat.id)
  const blocked = room.blocked.has(seat.id)
  const status = mine ? 'Selecionada' : taken ? 'Ocupada' : blocked ? 'Bloqueada' : 'Disponível'
  return (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <Armchair size={25} className="shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="font-semibold">Fila {seat.row} · Poltrona {seat.number}</p>
          <p className="truncate text-xs text-muted">{[seatKindLabel(seat), status].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div className="flex gap-2 max-sm:w-full">
        <Button className="max-sm:flex-1" variant="ghost" onClick={onBack}>Voltar à sala</Button>
        {(mine || (!taken && !blocked)) && (
          <Button className="max-sm:flex-1" variant="accent" onClick={onToggle}>{mine ? 'Desmarcar' : 'Marcar'} {seat.id}</Button>
        )}
      </div>
    </>
  )
}

function SessionPicker({ film, session, onChange }: { film: Film; session: Session; onChange: (id: string) => void }) {
  const program = useFilmSessions(film, session.cinemaId)
  const day = program.dayOf(session)
  const days = program.days.includes(day) ? program.days : [...program.days, day].sort()
  return (
    <div className="flex min-w-0 items-center gap-2 max-lg:order-last max-lg:w-full max-lg:justify-center lg:flex-1 lg:basis-0 lg:justify-center">
      <label className="relative shrink-0">
        <span className="sr-only">Dia</span>
        <select
          value={day}
          onChange={(e) => {
            const first = program.on(e.target.value).find((s) => !isPast(s.date, s.time))
            if (first) onChange(first.id)
          }}
          className="select-themed h-9 appearance-none rounded-lg border border-line bg-elevated pr-7 pl-3 text-xs capitalize transition hover:border-fg/30 focus:border-accent sm:pr-8 sm:pl-4 sm:text-sm"
        >
          {days.map((d) => <option key={d} value={d}>{dayLabel(d)} {dayNumber(d)}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-muted" />
      </label>
      <Scroller label="Horário" active={session.id} fade={20} className="min-w-0" contentClassName="gap-1 p-1 text-xs tabular-nums sm:text-sm">
        {program.on(day).map((s) => (
          <button
            key={s.id}
            aria-pressed={s.id === session.id}
            disabled={isPast(s.date, s.time) || s.soldOut}
            onClick={() => onChange(s.id)}
            title={[sessionLabel(s), s.midnightMessage, s.soldOut ? s.blockMessage || 'Sessão lotada' : ''].filter(Boolean).join(' · ')}
            aria-label={`${s.time}, ${s.soldOut ? 'lotada, ' : ''}${sessionLabel(s)}`}
            className="flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-muted transition hover:bg-raised disabled:opacity-35 aria-pressed:bg-accent/15 aria-pressed:font-semibold aria-pressed:text-accent sm:px-3"
          >
            {s.time}<span className="text-[9.5px] font-semibold tracking-wide opacity-65">{s.soldOut ? 'Lotada' : sessionTag(s)}</span>
          </button>
        ))}
      </Scroller>
    </div>
  )
}
