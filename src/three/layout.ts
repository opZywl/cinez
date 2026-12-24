import { createContext, useContext } from 'react'
import type { MapaAssentos, TipoAssento } from '../../api/ingresso.ts'
import { seededRandom } from '../lib/format'

export type SeatKind = TipoAssento
export type Vec3 = [number, number, number]

export interface SeatInfo {
  id: string
  row: string
  number: string
  index: number
  line: number
  col: number
  kind: SeatKind
  pair?: 'start' | 'end'
  note?: string
  position: Vec3
}

export interface Layout {
  key: string
  seats: SeatInfo[]
  byId: Map<string, SeatInfo>
  rows: { label: string; line: number }[]
  lines: number
  cols: number
  rowDepth: number
  rowRise: number
  firstRowZ: number
  aisles: { x: number; half: number; lines: Set<number> }[]
  room: { halfWidth: number; front: number; back: number; height: number }
  screen: { width: number; height: number; y: number; z: number }
  scale: number
}

const SEAT_GAP = 0.95
const ROW_DEPTH = 1.4
const ROW_RISE = 0.42
const FRONT = -1.6
const SCREEN_Z = -0.9
const SCREEN_RATIO = 13 / 5.44
const SCREEN_SHARE = 0.885
const SCREEN_SILL = 1.7

export const rowZ = (layout: Layout, line: number) => layout.firstRowZ + line * layout.rowDepth
export const rowY = (layout: Layout, line: number) => line * layout.rowRise

export function floorAt(layout: Layout, z: number) {
  const i = Math.floor((z - (layout.firstRowZ - layout.rowDepth / 2)) / layout.rowDepth)
  return Math.max(0, Math.min(layout.lines - 1, i)) * layout.rowRise
}

function screenFor(halfWidth: number): Layout['screen'] {
  const width = halfWidth * 2 * SCREEN_SHARE
  const height = width / SCREEN_RATIO
  return { width, height, y: SCREEN_SILL + height / 2, z: SCREEN_Z }
}

const ceilingFor = (screen: Layout['screen'], lines: number) => Math.max(screen.y + screen.height / 2 + 1.7, (lines - 1) * ROW_RISE + 4.8)

const finish = (layout: Omit<Layout, 'byId'>): Layout => ({ ...layout, byId: new Map(layout.seats.map((s) => [s.id, s])) })

const DEMO_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
const DEMO_PER_ROW = 12
const DEMO_AISLE = 0.8

function demoSeatX(n: number) {
  const half = DEMO_PER_ROW / 2
  const side = n < half ? -1 : 1
  const k = n < half ? half - 1 - n : n - half
  return side * (DEMO_AISLE + SEAT_GAP / 2 + 0.05 + k * SEAT_GAP)
}

export const DEMO_LAYOUT: Layout = (() => {
  const firstRowZ = 6.4
  const screen = screenFor(8)
  const back = firstRowZ + DEMO_ROWS.length * ROW_DEPTH + 0.8
  const seats: SeatInfo[] = DEMO_ROWS.flatMap((row, r) =>
    Array.from({ length: DEMO_PER_ROW }, (_, n) => ({
      id: `${row}${n + 1}`,
      row,
      number: String(n + 1),
      index: r * DEMO_PER_ROW + n,
      line: r,
      col: n < DEMO_PER_ROW / 2 ? n : n + 1,
      kind: 'comum' as const,
      position: [demoSeatX(n), r * ROW_RISE, firstRowZ + r * ROW_DEPTH + 0.12] as Vec3,
    })),
  )
  return finish({
    key: 'demo',
    seats,
    rows: DEMO_ROWS.map((label, line) => ({ label, line })),
    lines: DEMO_ROWS.length,
    cols: DEMO_PER_ROW + 1,
    rowDepth: ROW_DEPTH,
    rowRise: ROW_RISE,
    firstRowZ,
    aisles: [{ x: 0, half: DEMO_AISLE, lines: new Set(DEMO_ROWS.keys()) }],
    room: { halfWidth: 8, front: FRONT, back, height: ceilingFor(screen, DEMO_ROWS.length) },
    screen,
    scale: 1,
  })
})()

function hash(text: string) {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i)
  return (h >>> 0).toString(36)
}

function aislesOf(map: MapaAssentos, center: number) {
  const rows = new Map<number, Set<number>>()
  for (const seat of map.seats) rows.set(seat.line, (rows.get(seat.line) ?? new Set()).add(seat.col))
  const filled = [...rows.values()]
  const inside = (cols: Set<number>, c: number) => c > Math.min(...cols) && c < Math.max(...cols)
  const open = Array.from({ length: map.cols }, (_, c) => filled.filter((cols) => !cols.has(c) && inside(cols, c)).length > filled.length * 0.45)
  const aisles: Layout['aisles'] = []
  for (let c = 0; c < map.cols; c++) {
    if (!open[c]) continue
    let end = c
    while (open[end + 1]) end++
    const lines = new Set(Array.from({ length: map.lines }, (_, line) => line).filter((line) => {
      const cols = rows.get(line)
      return !cols || !Array.from({ length: end - c + 1 }, (_, i) => c + i).some((col) => cols.has(col))
    }))
    aisles.push({ x: ((c + end) / 2 - center) * SEAT_GAP, half: Math.min(0.8, ((end - c + 1) * SEAT_GAP) / 2), lines })
    c = end
  }
  return aisles
}

function buildLayout(map: MapaAssentos, key: string): Layout {
  const center = (map.cols - 1) / 2
  const xs = map.seats.map((s) => (s.col - center) * SEAT_GAP)
  const reach = Math.max(0, ...xs.map(Math.abs)) + SEAT_GAP / 2
  const halfWidth = Math.max(8, reach + 1.45)
  const screen = screenFor(halfWidth)
  const firstRowZ = Math.max(6.4, screen.width * 0.44)
  const lines = Math.max(1, map.lines)
  const back = firstRowZ + lines * ROW_DEPTH + 0.8
  const seats: SeatInfo[] = map.seats.map((s, index) => ({
    id: s.id,
    row: s.row,
    number: s.number,
    index,
    line: s.line,
    col: s.col,
    kind: s.type,
    pair: s.pair,
    note: s.note,
    position: [xs[index], s.line * ROW_RISE, firstRowZ + s.line * ROW_DEPTH + 0.12],
  }))
  return finish({
    key,
    seats,
    rows: map.rows,
    lines,
    cols: map.cols,
    rowDepth: ROW_DEPTH,
    rowRise: ROW_RISE,
    firstRowZ,
    aisles: aislesOf(map, center),
    room: { halfWidth, front: FRONT, back, height: ceilingFor(screen, lines) },
    screen,
    scale: Math.max(halfWidth / 8, (back - FRONT) / 22.8),
  })
}

const built = new Map<string, Layout>()

export function layoutFor(map: MapaAssentos) {
  const shape = map.seats.map((s) => `${s.id}@${s.line},${s.col}${s.type}${s.pair ?? ''}`).join('|')
  const key = `${map.cinemaId}-${map.sectionId}-${map.cols}x${map.lines}-${hash(shape)}`
  let layout = built.get(key)
  if (!layout) {
    if (built.size > 12) built.clear()
    layout = buildLayout(map, key)
    built.set(key, layout)
  }
  return layout
}

export const LayoutContext = createContext<Layout>(DEMO_LAYOUT)
export const useLayout = () => useContext(LayoutContext)

export function occupiedSeats(sessionId: string): Set<string> {
  const rand = seededRandom(sessionId)
  const fill = 0.22 + rand() * 0.25
  const out = new Set<string>()
  for (const s of DEMO_LAYOUT.seats) {
    const r = s.line
    const center = 1 - Math.abs(Number(s.number) - (DEMO_PER_ROW + 1) / 2) / (DEMO_PER_ROW / 2)
    const depth = Math.sin((r / (DEMO_ROWS.length - 1)) * Math.PI * 0.85 + 0.3)
    const p = fill * (0.35 + 0.9 * center * depth)
    if (rand() < p) out.add(s.id)
  }
  return out
}
