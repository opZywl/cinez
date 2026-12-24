import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Accessibility, Activity, Ban, Crown, HandHelping, Hash, Heart, Minus, MoveHorizontal, PersonStanding, Plus, RotateCcw, Sofa, type LucideIcon } from 'lucide-react'
import { SEAT_KINDS, seatKindLabel } from '../data/seats'
import type { Layout, SeatInfo, SeatKind } from '../three/layout'
import { roomMood, seatFit, type RoomMood } from '../three/roomMood'
import { Scroller } from './Scroller'
import { toolClass, toolIcon } from './buttonClass'
import { Button, Dialog } from './ui'
import './seat-map.css'

const ICONS: Partial<Record<SeatKind, LucideIcon>> = {
  cadeirante: Accessibility,
  acompanhante: HandHelping,
  obeso: MoveHorizontal,
  mobilidade: PersonStanding,
  casal: Heart,
  vip: Crown,
  movimento: Activity,
  duplo: Sofa,
}

const ZOOMS = [1, 1.45, 2, 2.7]
const OCCUPIED = '#463f4a'
const MINE = '#ffeb9c'

type SeatState = 'free' | 'mine' | 'occupied' | 'blocked'

const STATE_TEXT: Record<SeatState, string> = { free: 'disponível', mine: 'selecionada', occupied: 'ocupada', blocked: 'bloqueada' }

interface MapProps {
  layout: Layout
  occupied: Set<string>
  blocked: Set<string>
  selected: string[]
  mood?: RoomMood
  still?: string
  onSelect: (seat: SeatInfo) => void
}

export function SeatMap({ layout, occupied, blocked, selected, mood = roomMood(), still, onSelect }: MapProps) {
  const box = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<{ w: number; h: number } | null>(null)
  const [level, setLevel] = useState(0)
  const [numbers, setNumbers] = useState(false)
  const anchor = useRef<{ x: number; y: number } | null>(null)
  const mine = useMemo(() => new Set(selected), [selected])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const update = () => setArea((prev) => (prev?.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { cols, lines } = layout
  const usable = area ? area.w - 36 : 0
  const wide = usable / (2.44 + cols * 1.14)
  const byWidth = wide * 1.15 >= 16 ? wide : (usable - 32) / (0.14 + cols * 1.14)
  const roomy = !!area && area.w >= 900
  const screen = area ? Math.round(Math.max(40, Math.min(124, area.h * (roomy ? 0.18 : 0.13)))) : 0
  const fit = area ? Math.min(byWidth, (area.h - screen - (roomy ? 62 : 158)) / (lines * 1.14)) : 24
  const seat = Math.round(Math.max(numbers ? 20 : 10, Math.min(40, fit)) * ZOOMS[level] * 10) / 10
  const gap = Math.round(seat * 0.14 * 10) / 10
  const label = Math.max(16, seat * 1.15)
  const pinned = !!area && 2 * label + cols * seat + (cols + 1) * gap + 32 > area.w

  useLayoutEffect(() => {
    const el = box.current
    if (!el || !area) return
    const a = anchor.current
    anchor.current = null
    if (a) {
      el.scrollLeft = a.x * el.scrollWidth - el.clientWidth / 2
      el.scrollTop = a.y * el.scrollHeight - el.clientHeight / 2
    }
  }, [level, area, numbers])

  const measured = area !== null
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !measured) return
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [layout, measured])

  const zoomTo = (next: number) => {
    const el = box.current
    if (el) anchor.current = { x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth, y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight }
    setLevel(next)
  }

  const touch = (info: SeatInfo) => {
    const el = box.current
    if (!el || level || seat >= 20 || !window.matchMedia('(pointer: coarse)').matches) return onSelect(info)
    anchor.current = { x: (info.col + 1.5) / (cols + 2), y: (info.line + 4) / (lines + 5) }
    setLevel(ZOOMS.findIndex((zoom) => zoom * seat >= 22 || zoom === ZOOMS.at(-1)))
  }

  const stateOf = (id: string): SeatState => (mine.has(id) ? 'mine' : occupied.has(id) ? 'occupied' : blocked.has(id) ? 'blocked' : 'free')

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b090c]">
      {still && <img src={still} alt="" className="map-spill" />}
      <div ref={box} className="thin-scrollbar absolute inset-0 isolate overflow-auto overscroll-contain">
        <div className={`flex min-h-full w-max min-w-full px-4 ${roomy && !level ? 'py-4' : 'pt-16 pb-20'}`}>
          {area && (
            <div
              className="m-auto grid"
              style={{
                gridTemplateColumns: `${label}px repeat(${cols}, ${seat}px) ${label}px`,
                gridTemplateRows: `auto repeat(${lines}, ${seat}px)`,
                gap: `${gap}px`,
              }}
            >
              <div className="map-screen" style={{ gridColumn: '1 / -1', gridRow: 1, height: screen }} aria-hidden>
                {still ? <img src={still} alt="" className="map-still" /> : <span className="map-still headline">Tela</span>}
              </div>
              {pinned && <><span className="map-gutter left-0" style={{ gridColumn: 1 }} /><span className="map-gutter right-0" style={{ gridColumn: cols + 2 }} /></>}
              {layout.rows.map((r) => (
                <Fragment key={r.line}>
                  <RowLabel text={r.label} size={seat} pinned={pinned} style={{ gridColumn: 1, gridRow: r.line + 2, left: 0 }} />
                  <RowLabel text={r.label} size={seat} pinned={pinned} style={{ gridColumn: cols + 2, gridRow: r.line + 2, right: 0 }} />
                </Fragment>
              ))}
              {layout.seats.map((s) => (
                <SeatButton key={s.id} seat={s} state={stateOf(s.id)} size={seat} gap={gap} numbers={numbers} mood={mood} onSelect={touch} />
              ))}
            </div>
          )}
        </div>
      </div>
      {(!roomy || level > 0) && <div className="map-fade" />}
      <button type="button" className={`${toolClass} absolute top-3 right-3 sm:right-8`} aria-pressed={numbers} onClick={() => { zoomTo(level); setNumbers(!numbers) }}>
        <Hash size={16} />Numeração
      </button>
      <div className="absolute right-3 bottom-3 flex gap-1 sm:right-8" role="group" aria-label="Zoom do mapa">
        <button type="button" className={toolIcon} aria-label="Diminuir mapa" disabled={level === 0} onClick={() => zoomTo(level - 1)}><Minus size={18} /></button>
        <button type="button" className={toolIcon} aria-label="Mapa inteiro" disabled={level === 0} onClick={() => zoomTo(0)}><RotateCcw size={16} /></button>
        <button type="button" className={toolIcon} aria-label="Aumentar mapa" disabled={level === ZOOMS.length - 1} onClick={() => zoomTo(level + 1)}><Plus size={18} /></button>
      </div>
    </div>
  )
}

function RowLabel({ text, size, pinned, style }: { text: string; size: number; pinned: boolean; style: CSSProperties }) {
  return (
    <span aria-hidden className={`clock grid place-items-center text-muted ${pinned ? 'sticky z-3' : ''}`} style={{ ...style, fontSize: Math.max(12, Math.min(20, size * 0.56)) }}>
      {text}
    </span>
  )
}

function SeatButton({ seat, state, size, gap, numbers, mood, onSelect }: { seat: SeatInfo; state: SeatState; size: number; gap: number; numbers: boolean; mood: RoomMood; onSelect: (seat: SeatInfo) => void }) {
  const Icon = ICONS[seat.kind]
  const kind = seatKindLabel(seat)
  const name = [`Fila ${seat.row}, poltrona ${seat.number}`, kind, STATE_TEXT[state]].filter(Boolean).join(', ')
  const style = {
    '--seat': `${size}px`,
    gridColumn: seat.col + 2,
    gridRow: seat.line + 2,
    marginRight: seat.pair === 'start' ? -gap : undefined,
    width: seat.pair === 'start' ? size + gap : undefined,
    fontSize: Math.min(20, size * (seat.number.length > 2 ? 0.4 : 0.52)),
    color: state === 'mine' ? MINE : state === 'free' ? seatFit(seat.kind, mood).color ?? SEAT_KINDS[seat.kind].color : OCCUPIED,
  } as CSSProperties
  let content = null
  if (numbers) content = seat.number
  else if (state === 'blocked') content = size >= 18 && <Ban size={size * 0.44} strokeWidth={2.4} />
  else if (state !== 'occupied' && Icon && size >= 15) content = <Icon size={size * 0.46} strokeWidth={2.4} />
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      aria-pressed={state === 'mine'}
      disabled={state === 'occupied' || state === 'blocked'}
      onClick={() => onSelect(seat)}
      data-state={state}
      data-pair={seat.pair}
      data-space={seat.kind === 'cadeirante' || undefined}
      className="seat map-seat"
      style={style}
    >
      {content && <span className="clock">{content}</span>}
    </button>
  )
}

function Swatch({ kind, color, state = 'free' }: { kind?: SeatKind; color: string; state?: SeatState }) {
  return <span aria-hidden className="seat map-seat shrink-0" data-state={state} data-space={kind === 'cadeirante' || undefined} style={{ '--seat': '18px', color } as CSSProperties} />
}

export function SeatLegend({ layout, blocked, mood = roomMood() }: { layout: Layout; blocked: boolean; mood?: RoomMood }) {
  const kinds = useMemo(() => [...new Set(layout.seats.map((s) => s.kind))].filter((k) => k !== 'comum'), [layout])
  const plain = layout.seats.some((s) => s.kind === 'comum' && !seatFit(s.kind, mood).color)
  const item = 'flex shrink-0 items-center gap-2'
  return (
    <Scroller label="Legenda" focusable arrows={false} fade={18} className="min-w-0" contentClassName="items-center gap-x-5 py-1 text-sm text-muted sm:justify-center">
      {plain && <span className={item}><Swatch color={SEAT_KINDS.comum.color} />{SEAT_KINDS.comum.legend}</span>}
      <span className={item}><Swatch color={MINE} />Sua</span>
      <span className={item}><Swatch color={OCCUPIED} />Ocupada</span>
      {blocked && <span className={item}><Swatch color={OCCUPIED} state="blocked" />Bloqueada</span>}
      {kinds.map((k) => (
        <span key={k} className={item}><Swatch kind={k} color={seatFit(k, mood).color ?? SEAT_KINDS[k].color} />{SEAT_KINDS[k].legend}</span>
      ))}
    </Scroller>
  )
}

export function SeatNotice({ seat, onConfirm, onCancel }: { seat: SeatInfo | null; onConfirm: (seat: SeatInfo) => void; onCancel: () => void }) {
  const [shown, setShown] = useState<SeatInfo | null>(seat)
  if (seat && seat !== shown) setShown(seat)
  const info = shown && SEAT_KINDS[shown.kind]
  const Icon = shown && ICONS[shown.kind]
  const title = shown && (shown.kind === 'duplo' && shown.note ? shown.note : info?.title)
  return (
    <Dialog open={!!seat} onClose={onCancel} aria-labelledby="seat-notice-title" className="w-[min(94vw,29rem)] p-6 sm:p-8">
      {shown && info && (
        <>
          <span className="grid size-16 place-items-center rounded-card text-white" style={{ backgroundColor: info.color }}>{Icon && <Icon size={32} strokeWidth={2.2} />}</span>
          <h2 id="seat-notice-title" className="headline mt-5 text-[2.5rem]">{title}</h2>
          <p className="mt-2 font-semibold">Fila {shown.row}, poltrona {shown.number}</p>
          <p className="mt-3 text-lg leading-relaxed text-muted">{info.description}</p>
          <div className="mt-7 flex gap-2 max-sm:flex-col-reverse">
            <Button variant="quiet" onClick={onCancel}>Escolher outro</Button>
            <Button className="flex-1" onClick={() => onConfirm(shown)}>Ficar com este lugar</Button>
          </div>
        </>
      )}
    </Dialog>
  )
}
