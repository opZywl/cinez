export const PLAYING = 1

export function playerState(message: unknown): number | undefined {
  if (typeof message !== 'string') return undefined
  try {
    const { event, info } = JSON.parse(message)
    const state = event === 'onStateChange' ? info : info?.playerState
    return typeof state === 'number' ? state : undefined
  } catch {
    return undefined
  }
}
