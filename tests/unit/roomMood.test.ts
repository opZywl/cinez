import { describe, expect, it } from 'vitest'
import { roomMood, seatFit, seatForm } from '../../src/three/roomMood'

describe('sala especial', () => {
  it('deixa a sala VIP com poltrona larga e a luz do laser quando a API manda os dois', () => {
    const mood = roomMood(['VIP', 'Laser'])
    expect(mood.name).toBe('VIP · Laser')
    expect(mood.vipSeats).toBe(true)
    expect(mood.led).toBe('#5ec8ff')
    expect(seatForm('casal', mood)).toBe('namoradeira')
    expect(seatFit('casal', mood).color).toBe('#c9863a')
  })

  it('usa o nome que a API enviou e não troca Infinity por XD', () => {
    const laser = roomMood(['Laser'])
    expect(laser.vipSeats).toBe(false)
    expect(seatForm('comum', laser)).toBe('poltrona')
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
    expect(seatForm('comum', mood)).toBe('poltrona')
    expect(seatFit('comum', mood)).toEqual({ x: 1, y: 1, z: 1, lift: 0 })
  })

  it('diferencia cadeirante, obeso e simulador da poltrona comum', () => {
    const plain = roomMood([])
    expect(seatForm('cadeirante', plain)).toBe('cadeira')
    expect(seatForm('obeso', plain)).toBe('larga')
    expect(seatForm('movimento', plain)).toBe('dbox')
    expect(seatFit('vip', plain).color).toBe('#c9863a')
    expect(seatForm('comum', roomMood(['D-BOX']))).toBe('dbox')
  })
})
