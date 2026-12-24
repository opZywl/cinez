import { describe, expect, it } from 'vitest'
import { coverUV } from '../../src/three/screenCover'

/** Amostra cantos + centro da tela. */
const SAMPLES = [
  [0, 0],
  [0.5, 0],
  [1, 0],
  [0, 0.5],
  [0.5, 0.5],
  [1, 0.5],
  [0, 1],
  [0.5, 1],
  [1, 1],
] as const

describe('coverUV na tela do cinema', () => {
  it('mantém UVs dentro de [0,1] para PosterHorizontal 4:1 do Ingresso', () => {
    const screenAspect = 13 / 5.44
    for (const [u, v] of SAMPLES) {
      const p = coverUV(u, v, 4, screenAspect)
      expect(p.u).toBeGreaterThanOrEqual(0)
      expect(p.u).toBeLessThanOrEqual(1)
      expect(p.v).toBeGreaterThanOrEqual(0)
      expect(p.v).toBeLessThanOrEqual(1)
    }
  })

  it('preenche a altura inteira quando a imagem é mais larga que a tela', () => {
    const screenAspect = 2.39
    expect(coverUV(0.5, 0, 4, screenAspect).v).toBeCloseTo(0, 5)
    expect(coverUV(0.5, 1, 4, screenAspect).v).toBeCloseTo(1, 5)
    expect(coverUV(0, 0.5, 4, screenAspect).u).toBeGreaterThan(0)
    expect(coverUV(1, 0.5, 4, screenAspect).u).toBeLessThan(1)
  })

  it('recorta topo/base em 16:9 e sobe o enquadramento em cartaz vertical', () => {
    const screenAspect = 2.39
    const wide = coverUV(0.5, 0, 16 / 9, screenAspect)
    expect(wide.v).toBeGreaterThan(0)
    const poster = coverUV(0.5, 0.5, 2 / 3, screenAspect, 0.24)
    const centered = coverUV(0.5, 0.5, 2 / 3, screenAspect, 0)
    expect(poster.v).toBeGreaterThan(centered.v)
  })
})
