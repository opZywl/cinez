import { describe, expect, it } from 'vitest'
import { snackStep } from '../../src/lib/snacks'

describe('snackStep', () => {
  it('mantém o cardápio da sala de demonstração', () => {
    expect(snackStep(false, undefined)).toBe('menu')
    expect(snackStep(false, false)).toBe('menu')
  })

  it('pula a bomboniere quando o cinema não tem', () => {
    expect(snackStep(true, false)).toBe('skip')
  })

  it('mostra o balcão sem preço quando a API só confirma que existe', () => {
    expect(snackStep(true, true)).toBe('counter')
    expect(snackStep(true, undefined)).toBe('counter')
  })
})
