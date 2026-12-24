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

const event = {
  id: '25347',
  title: 'Vingadores: Doutor Destino',
  originalTitle: 'Avengers: Doomsday',
  countryOrigin: 'Estados Unidos',
  contentRating: '12 anos',
  duration: '165',
  synopsis: 'A terra enfrenta o Doutor Destino.',
  cast: 'Pedro Pascal, Vanessa Kirby',
  director: 'Anthony Russo',
  distributor: 'Disney',
  inPreSale: true,
  isComingSoon: true,
  premiereDate: { localDate: '2026-12-16T00:00:00+00:00' },
  siteURL: 'https://www.ingresso.com/filme/vingadores-doutor-destino',
  genres: ['Ação'],
  ratingDescriptors: ['Violência'],
  ratingDetails: { description: 'Violência e tensão.' },
  images: [{ type: 'PosterPortrait', url: 'https://ingresso-a.akamaihd.net/poster.webp' }],
  trailers: [{ url: 'https://www.youtube.com/watch?v=95SBXI0ijY0' }],
  tags: ['Pré-venda'],
}

const theater = {
  id: '1524',
  name: 'Cinépolis Shopping Galleria Campinas',
  cityId: '14',
  cityName: 'Campinas',
  corporation: 'Cinépolis',
  address: 'Rodovia Dom Pedro I',
  number: '500',
  neighborhood: 'Jardim Nilópolis',
  telephones: ['(19) 3000-0000'],
  totalRooms: 5,
  geolocation: { lat: -22.9, lng: -47.1 },
  siteURL: 'https://www.ingresso.com/cinema/galleria',
  properties: { hasBomboniere: true },
}

it('publica em cartaz, estreias, destaques e todos os cinemas da cidade', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.includes('/templates/nowplaying/')) return Response.json([event])
    if (url.includes('/templates/soon/')) return Response.json({ items: [{ ...event, id: '900', title: 'Estreia', isPlaying: false }] })
    if (url.includes('/templates/highlights/')) return Response.json([{ event, showtimes: [{ name: theater.name }] }])
    if (url.includes('/theaters/city/')) return Response.json([theater])
    return Response.json([])
  })
  vi.stubGlobal('fetch', fetchMock)
  const response = await call('catalogo/14')
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.films[0]).toMatchObject({
    id: 'ig-25347',
    originalTitle: 'Avengers: Doomsday',
    country: 'Estados Unidos',
    distributor: 'Disney',
    premiere: '2026-12-16',
    presale: true,
    ratingNote: 'Violência e tensão.',
    pageUrl: event.siteURL,
  })
  expect(body.premieres[0]).toMatchObject({ id: 'ig-900', comingSoon: true })
  expect(body.highlights).toEqual(['ig-25347'])
  expect(body.theaters[0]).toMatchObject({ id: '1524', phone: '(19) 3000-0000', rooms: 5, cityId: '14' })
  const urls = fetchMock.mock.calls.map((c) => String(c[0]))
  expect(urls.some((u) => u.includes('/templates/nowplaying/14?partnership=home'))).toBe(true)
  expect(urls.some((u) => u.includes('/templates/soon/14?partnership=home'))).toBe(true)
  expect(urls.some((u) => u.includes('/templates/highlights/14?partnership=home'))).toBe(true)
  expect(urls.some((u) => u.includes('/theaters/city/14?partnership=home'))).toBe(true)
})

it('lista os estados com as cidades em ordem', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    expect(String(url)).toContain('/states?partnership=home')
    return Response.json([
      { name: 'São Paulo', uf: 'SP', cities: [{ id: 1, name: 'São Paulo' }, { id: '14', name: 'Campinas' }] },
      { name: 'Acre', uf: 'AC', cities: [] },
    ])
  }))
  const response = await call('estados')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual([
    { uf: 'SP', name: 'São Paulo', cities: [{ id: '14', name: 'Campinas' }, { id: '1', name: 'São Paulo' }] },
  ])
})

it('mantém sessão lotada, aviso de madrugada e ficha do cinema', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('/sessions/')) {
      return Response.json([{
        date: '2099-01-02',
        movies: [{
          id: '9',
          title: 'Lotado',
          genres: ['Drama'],
          contentRating: '14 anos',
          rooms: [{
            name: 'Sala 1',
            sessions: [{
              id: '55',
              price: 32,
              type: ['Legendado'],
              time: '00:10',
              enabled: false,
              blockMessage: 'Sessão lotada.',
              midnightMessage: 'Essa sessão ocorrerá na madrugada.',
              hasSeatSelection: true,
              siteURL: 'https://checkout.ingresso.com/?sessionId=55',
              date: { localDate: '2099-01-02T00:10:00-03:00', hour: '00:10' },
            }],
          }],
        }],
      }])
    }
    if (url.includes('/theaters/135')) return Response.json([theater, { ...theater, id: '135', cityId: '14' }])
    return Response.json([])
  }))
  const response = await call('programacao/135')
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.sessions[0]).toMatchObject({
    id: 'ig-55',
    time: '00:10',
    soldOut: true,
    blockMessage: 'Sessão lotada.',
    midnightMessage: 'Essa sessão ocorrerá na madrugada.',
    seatSelection: true,
  })
  expect(body.theater).toMatchObject({ id: '135', rooms: 5 })
})

it('guarda o alias da API e não inventa laser pelo nome da sala', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('/sessions/')) {
      return Response.json([{
        date: '2099-01-02',
        movies: [{
          id: '9',
          title: 'Formatos',
          genres: ['Ação'],
          contentRating: '12 anos',
          rooms: [{
            name: 'Sala 4 - LASER',
            sessions: [
              {
                id: '70',
                price: 40,
                type: ['Dolby Atmos', 'Infinity Vision', 'Dublado'],
                types: [
                  { name: 'Dolby Atmos', alias: 'Dolby Atmos', display: true },
                  { name: 'Infinity Vision', alias: 'INFINITY VISION', display: true },
                  { name: 'Dublado', alias: 'DUB', display: true },
                ],
                time: '16:40',
                date: { localDate: '2099-01-02T16:40:00-03:00', hour: '16:40' },
              },
              {
                id: '71',
                price: 90,
                type: ['Vip', 'Laser', 'Dublado'],
                types: [
                  { name: 'Vip', alias: 'VIP', display: true },
                  { name: 'Laser', alias: 'Laser', display: true },
                  { name: 'Dublado', alias: 'DUB', display: true },
                ],
                time: '14:10',
                date: { localDate: '2099-01-02T14:10:00-03:00', hour: '14:10' },
              },
            ],
          }],
        }],
      }])
    }
    if (url.includes('/theaters/135')) return Response.json([{ ...theater, id: '135' }])
    return Response.json([])
  }))
  const body = await (await call('programacao/135')).json()
  expect(body.sessions.map((s: { id: string; room: string; format: string; tags: string[] }) => ({
    id: s.id, room: s.room, format: s.format, tags: s.tags,
  }))).toEqual([
    { id: 'ig-71', room: 'Sala 4 - LASER', format: 'Dublado', tags: ['VIP', 'Laser'] },
    { id: 'ig-70', room: 'Sala 4 - LASER', format: 'Dublado', tags: ['Dolby Atmos', 'INFINITY VISION'] },
  ])
})

it('trata a resposta vazia como cinema sem sessões', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('/sessions/')) return new Response(null, { status: 204 })
    if (url.includes('/theaters/1587')) return Response.json([{ ...theater, id: '1587', name: 'Outros eventos' }])
    return Response.json([])
  }))
  const response = await call('programacao/1587')
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ films: [], sessions: [], theater: { id: '1587' } })
})

it('responde não encontrado quando a sessão volta vazia', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
  expect((await call('sessao/123')).status).toBe(404)
})
