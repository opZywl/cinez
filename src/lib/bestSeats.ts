import { needsConfirmation } from '../data/seats'
import type { Layout, SeatInfo } from '../three/layout'

export interface SeatAvailability {
  layout: Layout
  occupied: Set<string>
  blocked: Set<string>
  max: number
}

// O mapa está ordenado pela posição física, inclusive nas salas com numeração invertida.
export function bestSeats({ layout, occupied, blocked, max }: SeatAvailability, count: number): SeatInfo[] {
  if (!Number.isInteger(count) || count < 1 || count > max) return []
  const center = (layout.cols - 1) / 2
  const idealLine = (layout.lines - 1) * 0.62
  let best: SeatInfo[] = []
  let score = Infinity
  let run = 0
  for (const [i, seat] of layout.seats.entries()) {
    if (blocked.has(seat.id) || occupied.has(seat.id) || needsConfirmation(seat.kind) || (count === 1 && seat.kind === 'casal')) {
      run = 0
      continue
    }
    const prev = layout.seats[i - 1]
    const adjacent = prev && prev.line === seat.line && prev.row === seat.row && prev.col + 1 === seat.col
    run = adjacent ? run + 1 : 1
    if (run < count) continue
    const first = layout.seats[i + 1 - count]
    if (first.pair === 'end' || seat.pair === 'start') continue
    const x = ((first.col + seat.col) / 2 - center) / layout.cols
    const y = (seat.line - idealLine) / layout.lines
    const distance = x * x + y * y
    if (distance < score) {
      score = distance
      best = layout.seats.slice(i + 1 - count, i + 1)
    }
  }
  return best
}
