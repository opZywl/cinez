import { describe, expect, it } from 'vitest'
import { roomMood, seatFit } from '../../src/three/roomMood'

describe('sala especial', () => {
  it('deixa a sala VIP com poltrona larga e a luz do laser quando os dois vêm juntos', () => {
    const mood = roomMood(['VIP', 'Laser'], 'Sala 6 - VIP LASER')
    expect(mood.name).toBe('VIP · Laser')
    expect(mood.vipSeats).toBe(true)
    expect(mood.led).toBe('#5ec8ff')
    const lounger = seatFit('casal', mood)
    expect(lounger.x).toBeGreaterThan(1.1)
    expect(lounger.z).toBeGreaterThan(1.1)
    expect(lounger.color).toBe('#c9863a')
  })

  it('mantém a poltrona comum numa sala laser e marca D-Box, Dolby, XD e 3D', () => {
    const laser = roomMood(['Laser'], 'Sala 1 - LASER')
    expect(laser.vipSeats).toBe(false)
    expect(seatFit('comum', laser)).toEqual({ x: 1, y: 1, z: 1, lift: 0 })
    expect(roomMood(['Dolby Atmos']).name).toBe('Dolby')
    expect(roomMood(['D-Box']).motion).toBe(true)
    expect(roomMood([], 'Infinity Vision').name).toBe('XD')
    expect(roomMood(['3D']).name).toBe('3D')
    expect(roomMood([], 'Sala 2').name).toBe('')
  })

  it('diferencia cadeirante, obeso e simulador da poltrona comum', () => {
    const plain = roomMood([])
    expect(seatFit('cadeirante', plain).y).toBeLessThan(0.4)
    expect(seatFit('obeso', plain).x).toBeGreaterThan(1.2)
    expect(seatFit('movimento', plain).lift).toBeGreaterThan(0)
    expect(seatFit('vip', plain).color).toBe('#c9863a')
  })
})
