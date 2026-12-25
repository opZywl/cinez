import { describe, expect, it } from 'vitest'
import { PLAYING, playerState } from '../../src/three/playerState'

describe('playerState', () => {
  it('lê o estado nos dois formatos que o player manda', () => {
    expect(playerState('{"event":"onStateChange","info":1}')).toBe(PLAYING)
    expect(playerState('{"event":"infoDelivery","info":{"playerState":3}}')).toBe(3)
  })

  it('ignora mensagens de outras origens e formatos', () => {
    for (const m of [undefined, { event: 'onStateChange', info: 1 }, 'texto', 'null', '{"event":"onReady","info":null}', '{"event":"infoDelivery","info":{"currentTime":2}}']) {
      expect(playerState(m)).toBeUndefined()
    }
  })
})
