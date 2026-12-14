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
  aisles: { x: number; half: number }[]
  room: { halfWidth: number; front: number; back: number; height: number }
  screen: { width: number; height: number; y: number; z: number }
  scale: number
  sconces: number[]
  wash: number[]
}

const SEAT_GAP = 0.95
const ROW_DEPTH = 1.4
const ROW_RISE = 0.42
const FRONT = -1
const SCREEN_Z = -0.9
const SCREEN_RATIO = 13 / 5.44

export const rowZ = (layout: Layout, line: number) => layout.firstRowZ + line * layout.rowDepth
export const rowY = (layout: Layout, line: number) => line * layout.rowRise

export function floorAt(layout: Layout, z: number) {
  const i = Math.floor((z - (layout.firstRowZ - layout.rowDepth / 2)) / layout.rowDepth)
  return Math.max(0, Math.min(layout.lines - 1, i)) * layout.rowRise
}

function sconcesFor(firstRowZ: number, back: number) {
  const list: number[] = []
  for (let z = firstRowZ - 1.1; z < back - 3.5; z += 4) list.push(z)
  return list
}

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
  const firstRowZ = 6.5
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
    aisles: [{ x: 0, half: DEMO_AISLE }],
    room: { halfWidth: 8, front: FRONT, back, height: 11 },
    screen: { width: 13, height: 5.44, y: 4.7, z: SCREEN_Z },
    scale: 1,
    sconces: sconcesFor(firstRowZ, back),
    wash: [2, 10, 17],
  })
})()

function hash(text: string) {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i)
  return (h >>> 0).toString(36)
}

function aislesOf(map: MapaAssentos, center: number) {
  const used = new Set(map.seats.map((s) => s.col))
  const aisles: Layout['aisles'] = []
  for (let c = 0; c < map.cols; c++) {
    if (used.has(c)) continue
    let end = c
    while (end + 1 < map.cols && !used.has(end + 1)) end++
    aisles.push({ x: ((c + end) / 2 - center) * SEAT_GAP, half: ((end - c + 1) * SEAT_GAP) / 2 })
    c = end
  }
  return aisles
}

function buildLayout(map: MapaAssentos, key: string): Layout {
  const center = (map.cols - 1) / 2
  const xs = map.seats.map((s) => (s.col - center) * SEAT_GAP)
  const reach = Math.max(0, ...xs.map(Math.abs)) + SEAT_GAP / 2
  const halfWidth = Math.max(8, reach + 1.45)
  const width = (halfWidth * 2 * 13) / 16
  const height = width / SCREEN_RATIO
  const screen = { width, height, y: 1.98 + height / 2, z: SCREEN_Z }
  const firstRowZ = Math.max(6.5, width / 2)
  const lines = Math.max(1, map.lines)
  const back = firstRowZ + lines * ROW_DEPTH + 0.8
  const length = back - FRONT
  const washCount = Math.max(3, Math.round(length / 8))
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
    room: {
      halfWidth,
      front: FRONT,
      back,
      height: Math.max(11, screen.y + height / 2 + 3.58, (lines - 1) * ROW_RISE + 7.2),
    },
    screen,
    scale: Math.max(halfWidth / 8, length / 22.3),
    sconces: sconcesFor(firstRowZ, back),
    wash: Array.from({ length: washCount }, (_, i) => FRONT + 3 + (i * (length - 7.3)) / (washCount - 1)),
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
