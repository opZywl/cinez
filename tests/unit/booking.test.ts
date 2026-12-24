import { describe, expect, it, vi } from 'vitest'
import { DEMO_LAYOUT, layoutFor } from '../../src/three/layout'
import { bestSeats, type SeatAvailability } from '../../src/lib/bestSeats'
import { toSeatMap, type MapaAssentos } from '../../api/ingresso'
import { calendar, shareText } from '../../src/lib/ticket'
import { wideOverview } from '../../src/three/framing'
import araujo from '../fixtures/1061.json'
import cinemark from '../fixtures/135.json'

function map(raw: Parameters<typeof toSeatMap>[0]): MapaAssentos {
  return { ...toSeatMap(raw), cinemaId: '1', sessionId: '1', sectionId: '1', seatSelection: true, updatedAt: '', maxTickets: 8 }
}

function available(): SeatAvailability {
  return { layout: DEMO_LAYOUT, occupied: new Set(), blocked: new Set(), max: 8 }
}

describe('melhores lugares', () => {
  it('prioriza o centro, respeita o corredor e a lotação por pedido', () => {
    const room = available()
    expect(bestSeats(room, 2).map((s) => s.id)).toEqual(['G5', 'G6'])
    room.occupied.add('G5')
    expect(bestSeats(room, 2).map((s) => s.id)).toEqual(['G7', 'G8'])
    room.blocked.add('G8')
    expect(bestSeats(room, 2).every((s) => s.id !== 'G5' && s.id !== 'G8')).toBe(true)
    expect(bestSeats(room, 7)).toEqual([])
    expect(bestSeats({ ...room, max: 1 }, 2)).toEqual([])
  })

  it('não divide pares nem atribui assentos preferenciais', () => {
    const data = map(cinemark)
    const room = { ...available(), layout: layoutFor(data), blocked: new Set(data.seats.filter((s) => s.status !== 'livre').map((s) => s.id)) }
    expect(bestSeats(room, 1)).toEqual([])
    expect(bestSeats(room, 2).map((s) => s.pair)).toEqual(['start', 'end'])
  })
})

it.each([0.52, 1, 1.9, 2.6])('enquadra as 387 poltronas MAX em aspecto %f', (aspect) => {
  const layout = layoutFor(map(araujo))
  const { pos, target, fov } = wideOverview(layout, [0, 38, 61], aspect)
  const pitch = Math.atan2(pos[1] - target[1], pos[2] - target[2])
  const tan = Math.tan(fov * Math.PI / 360)
  const sin = Math.sin(pitch)
  const cos = Math.cos(pitch)
  const projections = layout.seats.map(({ position: [x, y, z] }) => {
    const dz = pos[2] - z
    const dy = pos[1] - y
    const extent = (dz * cos + dy * sin) * tan
    return Math.max(Math.abs(x) / (extent * aspect), Math.abs(dz * sin - dy * cos) / extent)
  })
  expect(Math.max(...projections)).toBeLessThan(0.94)
  expect(Math.max(...projections)).toBeGreaterThan(0.75)
})

it('mantém meias dentro da seleção e soma os produtos', async () => {
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} })
  try {
    const { useBooking, lineItems, totalOf } = await import('../../src/store/booking')
    const cart = useBooking.getState()
    cart.startSession('demo')
    cart.replaceSeats(['A1', 'A2'], 2)
    cart.setMeia(2)
    cart.setSnack('pipoca-p', 1)
    cart.removeSeats(['A2'])
    expect(useBooking.getState().meia).toBe(1)
    expect(totalOf(lineItems(useBooking.getState()))).toBe(43)
    cart.startSession('nova')
    expect(totalOf(lineItems(useBooking.getState()))).toBe(0)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('exporta em UTC, dobra linhas UTF-8 e omite dados privados ao compartilhar', () => {
  const ticket = {
    filmTitle: 'Ação, aventura; ' + 'á'.repeat(80), date: '2026-12-14', time: '23:30', duration: 105,
    code: 'CZ-TESTE', filmId: '1', sessionId: '2', seats: ['F5', 'F6'], total: 20, room: 1,
    purchasedAt: '2026-12-14T10:00:00Z', owner: 'demo@example.org',
  }
  const ics = calendar(ticket)
  expect(ics).toContain('DTSTART:20261215T023000Z')
  expect(ics).toContain('DTEND:20261215T041500Z')
  expect(ics).toContain('Ação\\, aventura\\;')
  expect(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true)
  expect(shareText(ticket)).not.toContain(ticket.code)
  expect(shareText(ticket)).not.toContain(ticket.owner)
})
