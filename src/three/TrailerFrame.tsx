import { useEffect, useRef, useState } from 'react'
import { PLAYING, playerState } from './playerState'
import { frameBox } from './screenFrame'

const PLAYER = 'https://www.youtube-nocookie.com'
const GREET_EVERY = 400
const PATIENCE = 4000

export function TrailerFrame({ trailer, points }: { trailer: string; points: Parameters<typeof frameBox>[0] }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [visible, setVisible] = useState(false)
  const { left, top, width, height, clip } = frameBox(points)

  useEffect(() => {
    if (!loaded || visible) return
    const greet = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: trailer, channel: 'widget' }), PLAYER)
    const listen = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && playerState(e.data) === PLAYING) setVisible(true)
    }
    window.addEventListener('message', listen)
    greet()
    const greeting = window.setInterval(greet, GREET_EVERY)
    const giveUp = window.setTimeout(() => setVisible(true), PATIENCE)
    return () => {
      window.removeEventListener('message', listen)
      window.clearInterval(greeting)
      window.clearTimeout(giveUp)
    }
  }, [loaded, visible, trailer])

  return (
    <iframe
      ref={frame}
      title="Trailer na tela"
      src={`${PLAYER}/embed/${trailer}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      onLoad={() => setLoaded(true)}
      className={`fixed z-30 border-0 transition-opacity duration-700 ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      style={{ left, top, width, height, clipPath: clip }}
    />
  )
}
