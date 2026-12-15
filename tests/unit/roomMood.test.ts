import { describe, expect, it } from 'vitest'
import { roomMood, seatFit } from '../../src/three/roomMood'

describe('sala especial', () => {
  it('deixa a sala VIP com poltrona larga e a luz do laser quando a API manda os dois', () => {
    const mood = roomMood(['VIP', 'Laser'])
    expect(mood.name).toBe('VIP · Laser')
    expect(mood.vipSeats).toBe(true)
    expect(mood.led).toBe('#5ec8ff')
    const lounger = seatFit('casal', mood)
    expect(lounger.x).toBeGreaterThan(1.1)
    expect(lounger.z).toBeGreaterThan(1.1)
    expect(lounger.color).toBe('#c9863a')
  })

  it('usa o nome que a API enviou e não troca Infinity por XD', () => {
    const laser = roomMood(['Laser'])
    expect(laser.vipSeats).toBe(false)
    expect(seatFit('comum', laser)).toEqual({ x: 1, y: 1, z: 1, lift: 0 })
    expect(roomMood(['Dolby Atmos']).name).toBe('Dolby Atmos')
    expect(roomMood(['D-BOX']).motion).toBe(true)
    const infinity = roomMood(['INFINITY VISION'])
    const xd = roomMood(['XD'])
    expect(infinity.name).toBe('INFINITY VISION')
    expect(infinity.led).not.toBe(xd.led)
    expect(roomMood(['3D']).name).toBe('3D')
    expect(roomMood([]).name).toBe('')
  })

  it('não inventa laser numa sala cujo tipo é só Dolby e Infinity', () => {
    const mood = roomMood(['Dolby Atmos', 'INFINITY VISION'])
    expect(mood.name).toBe('Dolby Atmos · INFINITY VISION')
    expect(mood.led).toBe(roomMood(['INFINITY VISION']).led)
    expect(mood.vipSeats).toBe(false)
    expect(seatFit('comum', mood)).toEqual({ x: 1, y: 1, z: 1, lift: 0 })
  })

  it('diferencia cadeirante, obeso e simulador da poltrona comum', () => {
    const plain = roomMood([])
    expect(seatFit('cadeirante', plain).y).toBeLessThan(0.4)
    expect(seatFit('obeso', plain).x).toBeGreaterThan(1.2)
    expect(seatFit('movimento', plain).lift).toBeGreaterThan(0)
    expect(seatFit('vip', plain).color).toBe('#c9863a')
  })
})
