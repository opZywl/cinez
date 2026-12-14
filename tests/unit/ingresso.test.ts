import { afterEach, describe, expect, it, vi } from 'vitest'
import handler, { toSeatMap } from '../../api/ingresso'
import cinemark from '../fixtures/135.json'
import kinoplex from '../fixtures/136.json'
import cinesystem from '../fixtures/1001.json'
import cinepolis from '../fixtures/1057.json'
import araujo from '../fixtures/1061.json'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('mapas reais com a tela na parte inferior', () => {
  it.each([
    [cinemark, 86, 10, 10, 'A10', 'I1', 'I2'],
    [kinoplex, 54, 6, 12, 'A12', 'F1', 'A11'],
    [cinesystem, 288, 12, 31, 'A1', 'L23', 'I11'],
    [cinepolis, 322, 18, 24, 'A7', 'R1', 'A7'],
    [araujo, 387, 12, 40, '1-1', '12-40', '6-1'],
  ] as const)('gira 180°, mantém os %i lugares e bloqueia indisponíveis', (raw, count, lines, cols, first, last, blocked) => {
    const map = toSeatMap(raw)
    expect([map.lines, map.cols]).toEqual([lines, cols])
    expect(new Set(map.seats.map((s) => s.id)).size).toBe(count)
    expect(map.seats[0]).toMatchObject({ id: first, line: 0 })
    expect(map.seats.at(-1)).toMatchObject({ id: last, line: lines - 1, col: cols - 1 })
    expect(map.seats.find((s) => s.id === blocked)?.status).toBe('bloqueado')
  })

  it('preserva as duas metades da namoradeira depois da rotação', () => {
    const { seats } = toSeatMap(cinemark)
    expect(seats[0]).toMatchObject({ id: 'A10', col: 0, type: 'casal', pair: 'start' })
    expect(seats[1]).toMatchObject({ id: 'A9', col: 1, type: 'casal', pair: 'end' })
    expect(seats.filter((s) => s.pair === 'start')).toHaveLength(36)
    expect(toSeatMap(kinoplex).seats.filter((s) => s.pair === 'end')).toHaveLength(24)
  })

  it('mantém a orientação com tela em cima e bloqueia estados desconhecidos', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const raw = structuredClone(cinemark)
    raw.stage.upperLeft.line = 0
    raw.lines[0].seats[0].status = 'NewStatus'
    const { seats } = toSeatMap(raw)
    expect(seats[0]).toMatchObject({ id: 'I1', line: 0, col: 0, status: 'bloqueado', pair: 'start' })
    expect(log).toHaveBeenCalledWith(expect.stringContaining('ingresso.unknown_status'))
  })
})

const call = (path: string) => handler(new Request('https://cinez.example/api/ingresso/' + path))
const meta = { theatre: { id: '135' }, hasSeatSelection: true, sections: [{ id: 1 }] }

it('obtém a hora local do detalhe quando time vem nulo', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({
    id: '123', theater: { id: '135' }, event: { id: '99', title: 'Teste' }, time: null,
    realDate: { localDate: '2026-12-14T17:00:00-03:00', hour: '17:00' },
  })))
  const response = await call('sessao/123')
  expect((await response.json()).session).toMatchObject({ date: '2026-12-14', time: '17:00' })
})

it('compartilha apenas a leitura periódica na CDN', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json(meta))
    .mockResolvedValueOnce(Response.json(cinemark)).mockResolvedValueOnce(Response.json(kinoplex)))
  const live = await call('assentos/123')
  expect(live.headers.get('cache-control')).toContain('s-maxage=8')
  expect((await live.json()).seats).toHaveLength(86)
  const fresh = await call('conferencia/123')
  expect(fresh.headers.get('cache-control')).toBe('no-store')
  expect((await fresh.json()).seats).toHaveLength(54)
})

it('registra quebra de contrato sem guardar resposta inválida no cache', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json(meta)).mockResolvedValueOnce(Response.json({ rows: [] })))
  const response = await call('assentos/456')
  expect(response.status).toBe(502)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(JSON.parse(log.mock.calls[0][0])).toMatchObject({ event: 'ingresso.error', id: '456', reason: 'lines' })
})

it('distingue sessão sem lugar marcado de erro da integração', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ ...meta, hasSeatSelection: false })))
  const response = await call('assentos/789')
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ seatSelection: false, seats: [] })
})
