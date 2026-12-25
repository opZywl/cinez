import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ArrowRight, ArrowUpRight, ChevronDown, Eye, Hash, Info, LoaderCircle, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { MAX_SEATS, sessionLabel, sessionTag, stillOf, ticketPrices, type Film, type Session } from '../data/catalog'
import { fetchIngressoSeats, isIngressoSession, onSeatsUpdate, takenSeats, useIngressoSeats, useIngressoSession } from '../data/ingresso'
import { cinemaById, useFilmSessions } from '../data/program'
import { needsConfirmation, seatKindLabel } from '../data/seats'
import { brl, dayLabel, dayNumber, isPast } from '../lib/format'
import { BestSeats } from '../components/BestSeats'
import { SeatMark } from '../components/Brand'
import { CheckoutHeader, PageLoader } from '../components/Checkout'
import { checkoutSteps } from '../lib/checkoutSteps'
import { useCheckout } from '../lib/useCheckout'
import { prefersMap, rememberView } from '../lib/viewMode'
import { FilmDetails } from '../components/FilmDetails'
import { RatingBadge } from '../components/RatingBadge'
import { SceneBoundary } from '../components/SceneBoundary'
import { Scroller } from '../components/Scroller'
import { buttonClass, toolClass, toolIcon } from '../components/buttonClass'
import { SeatLegend, SeatMap, SeatNotice } from '../components/SeatMap'
import { Button, Dialog } from '../components/ui'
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

function AgeNotice({ rating, onCancel, onConfirm }: { rating?: Film['rating']; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Dialog open={!!rating} onClose={onCancel} aria-labelledby="age-title" className="w-[min(94vw,27rem)] p-6 sm:p-8">
      {rating && (
        <>
          <RatingBadge rating={rating} className="size-16! rounded-[11px]! text-[2.1rem]!" />
          <h2 id="age-title" className="headline mt-5 text-[2.6rem]">Classificação {rating}</h2>
          <p className="mt-2 text-lg leading-relaxed text-muted">Este filme não é recomendado para menores de {rating} anos.</p>
          <div className="mt-7 flex gap-2">
            <Button variant="quiet" onClick={onCancel}>Voltar</Button>
            <Button className="flex-1" onClick={onConfirm}>Continuar</Button>
          </div>
        </>
      )}
    </Dialog>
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
    <a href={session.buyUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: 'quiet' })}>
      Comprar no Ingresso.com <ArrowUpRight size={17} />
    </a>
  ) : null
  const loading = (
    <RoomMessage busy title="Abrindo a sala…">
      {real ? 'Buscando o mapa de poltronas no Ingresso.com.' : 'Preparando a sala de demonstração.'}
    </RoomMessage>
  )
  const mapView = room && <SeatMap layout={room.layout} occupied={room.occupied} blocked={room.blocked} selected={seats} mood={mood} still={stillOf(film)} onSelect={select} />

  let stage: ReactNode
  if (!room) {
    if (state.status === 'error') {
      stage = (
        <RoomMessage
          title="O mapa da sala não abriu"
          actions={<><Button onClick={() => query.refetch()} disabled={query.isFetching}>{query.isFetching ? 'Tentando…' : 'Tentar de novo'}</Button>{buy}</>}
        >
          O Ingresso.com não respondeu agora. Tente de novo em instantes.
        </RoomMessage>
      )
    } else if (state.status === 'unavailable') {
      stage = (
        <RoomMessage title="Sessão sem lugar marcado" actions={buy}>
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
          <>
            <div className="absolute top-3 right-3 flex gap-1 sm:right-8">
              <button type="button" className={toolClass} aria-pressed={scene.showNumbers} onClick={scene.toggleNumbers}><Hash size={16} />Numeração</button>
              <button type="button" className={toolClass} aria-pressed={scene.preview} onClick={() => scene.setPreview(!scene.preview)}><Eye size={17} />Vista da tela</button>
            </div>
            <div className="absolute right-3 bottom-3 flex gap-1 sm:right-8" role="group" aria-label="Câmera">
              <button type="button" className={toolIcon} aria-label="Afastar" disabled={scene.zoom >= 1.15} onClick={() => scene.setZoom(scene.zoom + 0.15)}><Minus size={18} /></button>
              <button type="button" className={toolIcon} aria-label="Centralizar sala" onClick={() => { scene.setZoom(1); scene.setMode('intro') }}><RotateCcw size={16} /></button>
              <button type="button" className={toolIcon} aria-label="Aproximar" disabled={scene.zoom <= 0.58} onClick={() => scene.setZoom(scene.zoom - 0.15)}><Plus size={18} /></button>
            </div>
          </>
        )}
        {(scene.preview || focus) && (
          <p className="pointer-events-none absolute bottom-16 left-1/2 w-max max-w-[95%] -translate-x-1/2 rounded-control bg-white px-4 py-2 text-center font-semibold text-carbon md:bottom-4">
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
  const change = [
    sessionGone && 'Esta sessão esgotou.',
    roomChanged && `A sala agora é ${liveSession.room}.`,
    timeChanged && `O horário agora é ${liveSession.time}.`,
  ].filter(Boolean).join(' ')
  return (
    <div data-light="off" className="flex h-dvh min-h-[570px] flex-col bg-[#0b090c]! [&>header]:bg-transparent!">
      <CheckoutHeader step="assentos" sessionId={session.id} steps={checkoutSteps(session)} />
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">Escolha de poltronas para {film.title}</h1>
        <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2.5 px-4 pb-3 sm:px-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto] lg:gap-x-10">
          <div className="min-w-0">
            <button type="button" onClick={() => setInfoOpen(true)} className="group flex max-w-full items-center gap-2 text-left" aria-label={`Sobre o filme ${film.title}`}>
              <span className="headline truncate pb-1 text-[1.55rem] text-nowrap! sm:text-[1.9rem] decoration-2 underline-offset-4 group-hover:underline">{film.title}</span>
              <Info className="shrink-0 text-muted" size={17} />
            </button>
            <p className="truncate text-sm text-muted">{[cinema?.name, sessionLabel(session)].filter(Boolean).join(' · ')}</p>
          </div>
          <SessionPicker film={film} session={session} onChange={(id) => !checking && navigate(`/compra/${id}/assentos`, { replace: true })} />
          <div role="group" aria-label="Ver a sala em" className="flex rounded-control bg-fg/12 p-1 max-lg:col-start-2 max-lg:row-start-1">
            {[false, true].map((map) => (
              <button key={String(map)} type="button" disabled={!room} aria-pressed={flat === map} onClick={() => { if (flat !== map) changeView(map) }}
                className="min-h-9 rounded-[6px] px-3 text-[.9375rem] font-medium transition-colors hover:bg-fg/12 disabled:opacity-50 aria-pressed:bg-fg aria-pressed:text-ink">
                {map ? 'Mapa' : 'Sala 3D'}
              </button>
            ))}
          </div>
          <p role="status" className={change ? 'col-span-full font-semibold text-accent' : 'sr-only'}>{change}</p>
        </div>

        <section aria-label="Sala" className="relative min-h-0 flex-1 overflow-hidden">
          {stage}
          {real && room && !focus && query.data && <LiveBadge failed={query.isRefetchError} updatedAt={Date.parse(query.data.updatedAt)} />}
          {room && !soldOut && !focus && <div className="absolute bottom-3 left-3 sm:left-8"><BestSeats room={room} disabled={checking} /></div>}
          <div role="status" className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-4">
            {toast && <p className="enter rounded-control bg-white px-5 py-3 text-center font-semibold text-carbon">{toast.text}</p>}
          </div>
        </section>

        <div className="relative z-10 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-6">
          <div className="py-2.5 sm:py-3">{room && <SeatLegend layout={room.layout} blocked={room.blocked.size > 0} mood={mood} />}</div>
          {focus && room
            ? <FocusTicket seat={focus} room={room} mine={seats.includes(focus.id)} onBack={() => scene.setMode('overview')} onToggle={() => select(focus)} />
            : (
              <TicketBar
                stub={checking ? <><LoaderCircle size={20} className="animate-spin" />Confirmando…</> : <>Continuar <ArrowRight size={20} /></>}
                disabled={!seats.length || checking || !room}
                onStub={() => proceed()}
              >
                {seats.length ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-muted">{seats.length === 1 ? 'Sua poltrona' : 'Suas poltronas'}</p>
                      <Scroller label="Poltronas escolhidas" arrows={false} fade={16} className="-ml-2" contentClassName="gap-0.5">
                        {seats.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className="clock group flex min-h-10 shrink-0 items-center gap-1 rounded-control px-2 text-[2rem] text-accent transition-colors hover:bg-fg/10"
                            onClick={() => {
                              const seat = room?.layout.byId.get(s)
                              if (!seat) return
                              if (flat) select(seat)
                              else scene.focus(s)
                            }}
                            aria-label={flat ? `Remover ${s}` : `Ver da poltrona ${s}`}
                          >
                            {s}{flat ? <X size={17} strokeWidth={2.4} className="text-muted" /> : <Eye size={17} className="text-muted" />}
                          </button>
                        ))}
                      </Scroller>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm text-muted">A partir de</p>
                      <p className="clock mt-1 text-[1.7rem] sm:text-[2rem]">{brl(seats.length * ticketPrices(session).meia)}</p>
                    </div>
                  </>
                ) : (
                  <div className="min-w-0 py-1.5">
                    <p className="headline text-[1.7rem] sm:text-[2rem]">{soldOut ? 'Sessão esgotada' : 'Toque nas poltronas livres'}</p>
                    <p className="mt-1 truncate text-sm text-muted">
                      {soldOut ? 'Escolha outro horário.' : `Inteira ${brl(ticketPrices(session).inteira)}, meia ${brl(ticketPrices(session).meia)}`}
                    </p>
                  </div>
                )}
              </TicketBar>
            )}
        </div>
      </main>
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

function TicketBar({ children, stub, disabled = false, onStub }: { children: ReactNode; stub: ReactNode; disabled?: boolean; onStub: () => void }) {
  return (
    <div data-light="on" className="paper mx-auto flex max-w-[1240px] bg-transparent!" style={{ viewTransitionName: 'order-ticket' }}>
      <div className="paper-sheet tear-right flex min-h-19 min-w-0 flex-1 items-center gap-4 px-4 py-2.5 sm:min-h-22 sm:gap-8 sm:px-7">{children}</div>
      <button type="button" disabled={disabled} onClick={onStub}
        className="paper-stub tear-left flex shrink-0 items-center justify-center gap-2 px-4 text-base font-semibold transition-colors enabled:hover:bg-seat-deep disabled:bg-raised disabled:text-subtle sm:min-w-56 sm:text-lg">
        {stub}
      </button>
    </div>
  )
}

function RoomMessage({ title, children, actions, busy = false }: { title: string; children?: ReactNode; actions?: ReactNode; busy?: boolean }) {
  return (
    <div role="status" className="absolute inset-0 grid place-items-center overflow-y-auto p-6">
      <div className="flex max-w-xl flex-col items-center gap-4 text-center">
        {busy && <span className="page-loader mb-2 flex gap-2" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <SeatMark key={i} up className="size-8" />)}</span>}
        <h2 className="headline text-[clamp(2.6rem,6vw,4.6rem)]">{title}</h2>
        {children && <p className="text-lg leading-relaxed text-muted">{children}</p>}
        {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

function LiveBadge({ failed, updatedAt }: { failed: boolean; updatedAt: number }) {
  const time = new Date(updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return (
    <p
      className="pointer-events-none absolute top-3 left-3 z-10 flex min-h-10 items-center gap-2 rounded-control bg-carbon/72 px-3.5 text-[.9375rem] font-semibold text-white sm:left-8"
      title={`Ocupação das poltronas direto do Ingresso.com, atualizada a cada 15 segundos. Última atualização às ${time}.`}
    >
      <span className={`size-2.5 rounded-full ${failed ? 'bg-glow' : 'bg-[#3fd57a]'}`} />
      {failed ? 'Reconectando…' : 'Ao vivo'}
      <span className="font-normal text-muted max-md:hidden">atualizado às {time}</span>
    </p>
  )
}

function FocusTicket({ seat, room, mine, onBack, onToggle }: { seat: SeatInfo; room: Room; mine: boolean; onBack: () => void; onToggle: () => void }) {
  const taken = room.occupied.has(seat.id)
  const blocked = room.blocked.has(seat.id)
  const status = mine ? 'Selecionada' : taken ? 'Ocupada' : blocked ? 'Bloqueada' : 'Disponível'
  return (
    <TicketBar stub={mine ? `Desmarcar ${seat.id}` : taken || blocked ? status : `Marcar ${seat.id}`} disabled={!mine && (taken || blocked)} onStub={onToggle}>
      <div className="min-w-0 flex-1">
        <p className="headline truncate pb-0.5 text-[1.7rem] text-nowrap! sm:text-[2rem]">Fila {seat.row}, poltrona {seat.number}</p>
        <p className="mt-0.5 truncate text-sm text-muted">{[seatKindLabel(seat), status].filter(Boolean).join(', ')}</p>
      </div>
      <Button variant="quiet" className="max-sm:px-3.5" onClick={onBack}><span>Voltar<span className="max-sm:hidden"> à sala</span></span></Button>
    </TicketBar>
  )
}

function SessionPicker({ film, session, onChange }: { film: Film; session: Session; onChange: (id: string) => void }) {
  const program = useFilmSessions(film, session.cinemaId)
  const day = program.dayOf(session)
  const days = program.days.includes(day) ? program.days : [...program.days, day].sort()
  return (
    <div className="flex min-w-0 items-center gap-3 max-lg:col-span-full">
      <label className="relative shrink-0">
        <span className="sr-only">Dia</span>
        <select
          value={day}
          onChange={(e) => {
            const first = program.on(e.target.value).find((s) => !isPast(s.date, s.time))
            if (first) onChange(first.id)
          }}
          className="select-themed field h-11 appearance-none pr-9 font-semibold capitalize"
        >
          {days.map((d) => <option key={d} value={d}>{dayLabel(d)} {dayNumber(d)}</option>)}
        </select>
        <ChevronDown size={17} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
      </label>
      <Scroller label="Horário" active={session.id} fade={24} className="min-w-0" contentClassName="gap-1">
        {program.on(day).map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === session.id}
            disabled={isPast(s.date, s.time) || s.soldOut}
            onClick={() => onChange(s.id)}
            title={[sessionLabel(s), s.midnightMessage, s.soldOut ? s.blockMessage || 'Sessão lotada' : ''].filter(Boolean).join(' · ')}
            aria-label={`${s.time} ${s.soldOut ? 'Lotada' : sessionTag(s)}, ${sessionLabel(s)}`}
            className="flex h-11 shrink-0 items-baseline gap-1.5 rounded-control px-3 pt-2 transition-colors hover:bg-fg/12 disabled:opacity-40 aria-pressed:bg-fg aria-pressed:text-ink"
          >
            <span className="clock text-[1.7rem]">{s.time}</span>{' '}
            <span className="text-xs font-semibold">{s.soldOut ? 'Lotada' : sessionTag(s)}</span>
          </button>
        ))}
      </Scroller>
    </div>
  )
}
