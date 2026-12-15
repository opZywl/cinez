import { describe, expect, it } from 'vitest'
import { ticketPrices, type Session } from '../../src/data/catalog'
import { matchFilm } from '../../src/lib/filmSearch'
import { chooseZoom, cityPoints, inBrazil, worldPoint } from '../../src/lib/geo'
import { offeredFilters, sessionMatches, toggleFilter } from '../../src/lib/sessionFilters'
import { frameBox, frameUsable } from '../../src/three/screenFrame'

const session = (patch: Partial<Session>): Session => ({
  id: 's',
  filmId: 'f',
  date: '2099-05-21',
  time: '19:20',
  room: 'Sala 2',
  format: 'Legendado',
  ...patch,
})

describe('filtros de sessão', () => {
  const dubbed = session({ time: '14:00', format: 'Dublado', tags: [] })
  const night = session({ time: '19:20', format: 'Legendado', tags: ['3D', 'VIP', 'Laser', 'Dolby Atmos'] })

  it('soma idioma, horário e sala, e troca os opostos', () => {
    let active = toggleFilter([], 'Dublado')
    active = toggleFilter(active, 'Tarde')
    expect(sessionMatches(dubbed, active)).toBe(true)
    expect(sessionMatches(night, active)).toBe(false)
    active = toggleFilter(active, '3D')
    expect(sessionMatches(dubbed, active)).toBe(false)
    active = toggleFilter(toggleFilter(toggleFilter(active, 'Legendado'), 'Noite'), 'VIP')
    expect(active).toEqual(['3D', 'Legendado', 'Noite', 'VIP'])
    expect(sessionMatches(night, active)).toBe(true)
    expect(sessionMatches(dubbed, active)).toBe(false)
  })

  it('filtra pelo tipo da API e ignora o nome da sala', () => {
    const sala = session({ room: 'Sala 4 - LASER', tags: ['Dolby Atmos', 'INFINITY VISION'] })
    expect(sessionMatches(sala, ['Laser'])).toBe(false)
    expect(sessionMatches(sala, ['Dolby Atmos', 'INFINITY VISION'])).toBe(true)
    expect(sessionMatches(sala, ['XD'])).toBe(false)
    expect(sessionMatches(session({ tags: ['XD'] }), ['XD'])).toBe(true)
    expect(sessionMatches(session({ room: 'D-BOX 2' }), ['D-BOX'])).toBe(false)
    expect(sessionMatches(session({ tags: ['D-BOX'] }), ['D-BOX'])).toBe(true)
    expect(offeredFilters([sala, session({ time: '14:00', format: 'Dublado', tags: ['XD'] })])).toEqual([
      'Dublado', 'Legendado', 'Dolby Atmos', 'INFINITY VISION', 'XD', 'Tarde', 'Noite',
    ])
  })
})

describe('preço da sessão', () => {
  it('usa o valor do ingresso e calcula a meia', () => {
    expect(ticketPrices({ price: 36 })).toEqual({ inteira: 36, meia: 18 })
    expect(ticketPrices({ price: 32.5 }).meia).toBe(16.25)
  })

  it('mantém a tabela de demonstração quando a sessão não traz preço', () => {
    expect(ticketPrices()).toEqual({ inteira: 48, meia: 24 })
    expect(ticketPrices({ price: 0 })).toEqual({ inteira: 48, meia: 24 })
  })
})

describe('busca de filme', () => {
  const films = [
    { title: 'Vingadores: Doutor Destino', originalTitle: 'Avengers: Doomsday' },
    { title: 'Duna - Parte 3', originalTitle: 'Dune: Part Three' },
  ]

  it('acha pelo título em português ou original e ignora acento', () => {
    expect(matchFilm(films, '')).toEqual(films)
    expect(matchFilm(films, 'a')).toEqual(films)
    expect(matchFilm(films, 'doomsday').map((f) => f.title)).toEqual(['Vingadores: Doutor Destino'])
    expect(matchFilm(films, 'duna').map((f) => f.title)).toEqual(['Duna - Parte 3'])
  })
})

describe('mapa', () => {
  it('aproxima quando os cinemas cabem na cidade e afasta quando estão longe', () => {
    const city = [
      { lat: -22.89, lng: -47.02 },
      { lat: -22.85, lng: -47.06 },
    ]
    const country = [
      { lat: -3.1, lng: -60.02 },
      { lat: -30.03, lng: -51.23 },
    ]
    expect(chooseZoom(city, 640, 280)).toBeGreaterThan(chooseZoom(country, 640, 280))
    const a = worldPoint(-22.89, -47.02, 12)
    const b = worldPoint(-22.85, -47.06, 12)
    expect(b.x).toBeLessThan(a.x)
    expect(b.y).toBeLessThan(a.y)
    expect(inBrazil(-23.55, -46.63)).toBe(true)
    expect(inBrazil(0, 0)).toBe(false)
    const clustered = cityPoints([...Array(5)].map(() => ({ lat: -23.55, lng: -46.63 })).concat([{ lat: -21.17, lng: -47.81 }]))
    expect(clustered).toHaveLength(5)
  })
})

describe('quadro da tela', () => {
  it('recorta o trailer no quadrilátero da tela', () => {
    const points = [
      { x: 100, y: 40 },
      { x: 500, y: 50 },
      { x: 480, y: 220 },
      { x: 120, y: 210 },
    ]
    const box = frameBox(points)
    expect(box).toMatchObject({ left: 100, top: 40, width: 400, height: 180 })
    expect(box.clip).toBe('polygon(0px 0px, 400px 10px, 380px 180px, 20px 170px)')
    expect(frameUsable(points, 800, 600)).toBe(true)
    expect(frameUsable([{ x: -400, y: -400 }, { x: -300, y: -400 }, { x: -300, y: -300 }, { x: -400, y: -300 }], 800, 600)).toBe(false)
  })
})
