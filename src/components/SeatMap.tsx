import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Accessibility, Activity, Ban, Crown, HandHelping, Hash, Heart, Minus, MoveHorizontal, PersonStanding, Plus, RotateCcw, Sofa, type LucideIcon } from 'lucide-react'
import { SEAT_KINDS, seatKindLabel } from '../data/seats'
import type { Layout, SeatInfo, SeatKind } from '../three/layout'
import { roomMood, seatFit, type RoomMood } from '../three/roomMood'
import { Scroller } from './Scroller'
import { Button } from './ui'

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
const OCCUPIED = '#3b3134'

type SeatState = 'free' | 'mine' | 'occupied' | 'blocked'

const STATE_TEXT: Record<SeatState, string> = { free: 'disponível', mine: 'selecionada', occupied: 'ocupada', blocked: 'bloqueada' }

interface MapProps {
  layout: Layout
  occupied: Set<string>
  blocked: Set<string>
  selected: string[]
  mood?: RoomMood
  onSelect: (seat: SeatInfo) => void
}

export function SeatMap({ layout, occupied, blocked, selected, mood = roomMood(), onSelect }: MapProps) {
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
  const fit = area ? Math.min(byWidth, (area.h - 180) / (lines * 1.14)) : 24
  const seat = Math.round(Math.max(numbers ? 22 : 11, Math.min(38, fit)) * ZOOMS[level] * 10) / 10
  const gap = Math.round(seat * 0.14 * 10) / 10
  const label = Math.max(16, seat * 1.15)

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

  const stateOf = (id: string): SeatState => (mine.has(id) ? 'mine' : occupied.has(id) ? 'occupied' : blocked.has(id) ? 'blocked' : 'free')

  return (
    <div className="absolute inset-0">
      <div ref={box} className="thin-scrollbar lamp absolute inset-0 overflow-auto overscroll-contain">
        <div className="flex min-h-full w-max min-w-full px-4 pt-14 pb-20">
          {area && (
            <div
              className="m-auto grid"
              style={{
                gridTemplateColumns: `${label}px repeat(${cols}, ${seat}px) ${label}px`,
                gridTemplateRows: `auto repeat(${lines}, ${seat}px)`,
                gap: `${gap}px`,
              }}
            >
              <div className="mb-3 flex flex-col items-center gap-1.5" style={{ gridColumn: `2 / ${cols + 2}`, gridRow: 1 }} aria-hidden>
                <span className="h-3 w-[88%] rounded-[50%] border-t-2 border-accent/70 shadow-[0_-10px_26px_-8px] shadow-accent/50" />
                <span className="eyebrow text-[0.62rem]">Tela</span>
              </div>
              {layout.rows.map((r) => (
                <Fragment key={r.line}>
                  <RowLabel text={r.label} size={seat} style={{ gridColumn: 1, gridRow: r.line + 2 }} />
                  <RowLabel text={r.label} size={seat} style={{ gridColumn: cols + 2, gridRow: r.line + 2 }} />
                </Fragment>
              ))}
              {layout.seats.map((s) => (
                <SeatButton key={s.id} seat={s} state={stateOf(s.id)} size={seat} gap={gap} numbers={numbers} mood={mood} onSelect={onSelect} />
              ))}
            </div>
          )}
        </div>
      </div>
      <button className="glass absolute top-3 right-3 flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition hover:border-accent/60 aria-pressed:text-accent sm:top-5 sm:right-8"
        aria-pressed={numbers} onClick={() => { zoomTo(level); setNumbers(!numbers) }}>
        <Hash size={14} />Numeração
      </button>
      <div className="glass absolute right-3 bottom-3 flex rounded-full border border-line p-0.5 sm:right-8 sm:bottom-5" role="group" aria-label="Zoom do mapa">
        <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10 disabled:opacity-40" aria-label="Diminuir mapa" disabled={level === 0} onClick={() => zoomTo(level - 1)}>
          <Minus size={15} />
        </button>
        <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10 disabled:opacity-40" aria-label="Mapa inteiro" disabled={level === 0} onClick={() => zoomTo(0)}>
          <RotateCcw size={14} />
        </button>
        <button className="grid size-9 place-items-center rounded-full hover:bg-fg/10 disabled:opacity-40" aria-label="Aumentar mapa" disabled={level === ZOOMS.length - 1} onClick={() => zoomTo(level + 1)}>
          <Plus size={15} />
        </button>
      </div>
    </div>
  )
}

function RowLabel({ text, size, style }: { text: string; size: number; style: CSSProperties }) {
  return (
    <span aria-hidden className="grid place-items-center leading-none font-semibold text-subtle tabular-nums" style={{ ...style, fontSize: Math.max(9, Math.min(13, size * 0.4)) }}>
      {text}
    </span>
  )
}

function SeatButton({ seat, state, size, gap, numbers, mood, onSelect }: { seat: SeatInfo; state: SeatState; size: number; gap: number; numbers: boolean; mood: RoomMood; onSelect: (seat: SeatInfo) => void }) {
  const info = SEAT_KINDS[seat.kind]
  const vip = !!seatFit(seat.kind, mood).color
  const Icon = vip ? Crown : ICONS[seat.kind]
  const kind = seatKindLabel(seat)
  const name = [`Fila ${seat.row}, poltrona ${seat.number}`, kind, STATE_TEXT[state]].filter(Boolean).join(', ')
  const round = `${Math.round(size * 0.3)}px`
  const style: CSSProperties = {
    gridColumn: seat.col + 2,
    gridRow: seat.line + 2,
    borderRadius: seat.pair === 'start' ? `${round} 3px 3px ${round}` : seat.pair === 'end' ? `3px ${round} ${round} 3px` : round,
    marginRight: seat.pair === 'start' ? -gap : undefined,
    fontSize: Math.min(13, size * (seat.number.length > 2 ? 0.32 : 0.4)),
  }
  if (state === 'free') style.backgroundColor = seatFit(seat.kind, mood).color ?? info.color
  if (state === 'occupied') style.backgroundColor = OCCUPIED
  const roomy = size >= 18
  let content = null
  if (numbers) content = seat.number
  else if (state === 'blocked') content = roomy && <Ban size={size * 0.45} strokeWidth={2} />
  else if (state !== 'occupied' && Icon && size >= 15) content = <Icon size={size * 0.52} strokeWidth={2.3} />
  const look = {
    free: 'text-white/90 shadow-[inset_0_-2px_0_rgb(0_0_0/.3)] hover:brightness-125 active:scale-90',
    mine: 'bg-accent text-ink shadow-[0_0_0_2px_rgb(255_191_105/.3),0_4px_14px_-4px_rgb(255_170_60/.7)]',
    occupied: 'cursor-not-allowed text-muted',
    blocked: 'cursor-not-allowed border border-dashed border-fg/30 text-subtle line-through',
  }[state]
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      aria-pressed={state === 'mine'}
      disabled={state === 'occupied' || state === 'blocked'}
      onClick={() => onSelect(seat)}
      className={`relative grid place-items-center overflow-hidden leading-none font-semibold tabular-nums transition-[filter,transform,background-color] duration-200 ${look}`}
      style={style}
    >
      {content}
    </button>
  )
}

function Swatch({ kind, className = '', color }: { kind?: SeatKind; className?: string; color?: string }) {
  const Icon = kind && ICONS[kind]
  return (
    <span className={`grid size-4 shrink-0 place-items-center rounded-[5px] text-white ${className}`} style={color ? { backgroundColor: color } : undefined}>
      {Icon && <Icon size={10} strokeWidth={2.6} />}
    </span>
  )
}

export function SeatLegend({ layout, blocked, mood = roomMood() }: { layout: Layout; blocked: boolean; mood?: RoomMood }) {
  const kinds = useMemo(() => [...new Set(layout.seats.map((s) => s.kind))].filter((k) => k !== 'comum'), [layout])
  const item = 'flex shrink-0 items-center gap-1.5'
  return (
    <Scroller label="Legenda" arrows={false} fade={18} className="min-w-0" contentClassName="items-center gap-x-4 py-1 text-xs text-muted max-md:justify-center">
      <span className={item}><Swatch color={mood.vipSeats ? '#c9863a' : SEAT_KINDS.comum.color} />{mood.vipSeats ? 'Poltrona VIP' : 'Disponível'}</span>
      <span className={item}><Swatch color={OCCUPIED} />Ocupada</span>
      <span className={item}><Swatch className="bg-accent" />Sua</span>
      {blocked && <span className={item}><Swatch className="border border-dashed border-fg/25" />Bloqueada</span>}
      {kinds.map((k) => {
        const vip = !!seatFit(k, mood).color && k !== 'vip'
        if (vip && mood.vipSeats) return null
        return <span key={k} className={item}><Swatch kind={vip ? 'vip' : k} color={seatFit(k, mood).color ?? SEAT_KINDS[k].color} />{vip ? 'Poltrona VIP' : SEAT_KINDS[k].legend}</span>
      })}
    </Scroller>
  )
}

export function SeatNotice({ seat, onConfirm, onCancel }: { seat: SeatInfo | null; onConfirm: (seat: SeatInfo) => void; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState<SeatInfo | null>(seat)
  if (seat && seat !== shown) setShown(seat)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (seat && !el.open) el.showModal()
    if (!seat && el.open) el.close()
  }, [seat])

  const info = shown && SEAT_KINDS[shown.kind]
  const Icon = shown && ICONS[shown.kind]
  const title = shown && (shown.kind === 'duplo' && shown.note ? shown.note : info?.title)
  return (
    <dialog
      ref={dialog}
      aria-labelledby="seat-notice-title"
      onClose={onCancel}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}
      className="m-auto w-[min(92%,430px)] rounded-3xl border border-line bg-surface p-6 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-[dialog-in_.3s_var(--ease-apple)] sm:p-7"
    >
      {shown && info && (
        <>
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-lg" style={{ backgroundColor: info.color }}>
              {Icon && <Icon size={24} strokeWidth={2.2} />}
            </span>
            <div className="min-w-0">
              <h2 id="seat-notice-title" className="text-lg leading-tight font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">Fila {shown.row} · Poltrona {shown.number}</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted">{info.description}</p>
          <div className="mt-7 flex flex-wrap justify-end gap-2 max-sm:flex-col-reverse">
            <Button variant="ghost" size="sm" onClick={() => dialog.current?.close()}>Escolher outro</Button>
            <Button variant="accent" size="sm" onClick={() => onConfirm(shown)}>Ficar com este lugar</Button>
          </div>
        </>
      )}
    </dialog>
  )
}
