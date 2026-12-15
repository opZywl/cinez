import { Suspense, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, Html, PerformanceMonitor } from '@react-three/drei'
import { seatKindLabel } from '../data/seats'
import { CameraRig } from './CameraRig'
import { Lights } from './Lights'
import { Room } from './Room'
import { Screen } from './Screen'
import { frameBox, frameUsable } from './screenFrame'
import { useScreenPortal } from './screenPortal'
import { SeatLabels } from './SeatLabels'
import { Seats } from './Seats'
import { DEMO_LAYOUT, LayoutContext, useLayout, type Layout } from './layout'
import { roomMood, type RoomMood } from './roomMood'
import { useScene } from './sceneStore'

interface Props {
  layout?: Layout
  occupied: Set<string>
  blocked?: Set<string>
  selected: string[]
  palette: [string, string, string]
  caption: string
  image?: string
  trailer?: string
  mood?: RoomMood
  interactive?: boolean
  onSeatClick?: (id: string) => void
}

const NONE = new Set<string>()

export default function Theater({ layout = DEMO_LAYOUT, occupied, blocked = NONE, selected, palette, caption, image, trailer, mood = roomMood(), interactive = true, onSeatClick }: Props) {
  const maxDpr = Math.min(window.devicePixelRatio || 1, layout.seats.length > 250 ? 1.35 : 1.75)
  const [dpr, setDpr] = useState(maxDpr)
  const s = layout.scale
  return (
    <>
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 48, near: 0.1, far: 120 * s, position: [0, 34 * s, 13 * s] }}
      onPointerMissed={() => useScene.getState().setHovered(null)}
      onCreated={({ camera }) => camera.layers.enable(1)}
      className="touch-none"
    >
      <LayoutContext value={layout}>
        <color attach="background" args={['#050404']} />
        <fog attach="fog" args={['#050404', 34 * s, 70 * s]} />
        <PerformanceMonitor onDecline={() => setDpr(Math.min(1, maxDpr))} onIncline={() => setDpr(maxDpr)} />
        <AdaptiveDpr pixelated={false} />

        <Suspense fallback={null}>
          <Lights palette={palette} mood={mood} />
        </Suspense>
        <Room mood={mood} />
        <Screen palette={palette} caption={caption} image={image} />
        <Seats occupied={occupied} blocked={blocked} selected={selected} interactive={interactive} mood={mood} onSeatClick={onSeatClick} />
        {interactive && <SeatLabels occupied={occupied} blocked={blocked} selected={selected} />}
        <CameraRig />
        {interactive && <HoverLabel occupied={occupied} blocked={blocked} selected={selected} mood={mood} />}
      </LayoutContext>
    </Canvas>
    {trailer && <ScreenTrailer trailer={trailer} />}
    </>
  )
}

function ScreenTrailer({ trailer }: { trailer: string }) {
  const points = useScreenPortal((s) => s.points)
  const mode = useScene((s) => s.mode)
  const seated = mode === 'pov' || mode === 'show'
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [on, setOn] = useState(!calm)
  useEffect(() => { if (!seated) setOn(!calm) }, [seated, calm])
  if (!seated || !points || !frameUsable(points, window.innerWidth, window.innerHeight)) return null
  const box = frameBox(points)
  return createPortal(
    <div className="pointer-events-none fixed z-30" style={{ left: box.left, top: box.top, width: box.width, height: box.height }}>
      {on ? (
        <iframe
          title="Trailer na tela"
          src={`https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          className="pointer-events-auto size-full border-0"
          style={{ clipPath: box.clip }}
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="pointer-events-auto absolute top-1/2 left-1/2 h-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/75 px-4 text-sm text-white">
          Assistir ao trailer
        </button>
      )}
      {on && (
        <button type="button" onClick={() => setOn(false)} className="pointer-events-auto fixed top-20 right-3 z-40 rounded-full border border-white/20 bg-black/80 px-3 py-1.5 text-xs text-white">
          Fechar trailer
        </button>
      )}
    </div>,
    document.body,
  )
}

function HoverLabel({ occupied, blocked, selected, mood }: { occupied: Set<string>; blocked: Set<string>; selected: string[]; mood: RoomMood }) {
  const layout = useLayout()
  const hovered = useScene((s) => s.hovered)
  const mode = useScene((s) => s.mode)
  const preview = useScene((s) => s.preview)
  const seat = hovered ? layout.byId.get(hovered) : undefined
  if (!seat || mode !== 'overview') return null
  const status = selected.includes(seat.id) ? 'Selecionada' : occupied.has(seat.id) ? 'Ocupada' : blocked.has(seat.id) ? 'Bloqueada' : 'Disponível'
  const kind = mood.vipSeats && (seat.kind === 'comum' || seat.kind === 'casal' || seat.kind === 'duplo') ? 'Poltrona VIP' : seatKindLabel(seat)
  return (
    <Html
      position={[seat.position[0], seat.position[1] + 1.75, seat.position[2]]}
      center
      style={{ pointerEvents: 'none' }}
      zIndexRange={[20, 0]}
    >
      <div className="glass whitespace-nowrap rounded-2xl border border-line px-3 py-1.5 text-xs font-medium text-fg shadow-xl">
        Fila {seat.row} · {seat.number}
        <span className={status === 'Ocupada' || status === 'Bloqueada' ? 'text-muted' : 'text-accent'}> — {status}</span>
        {kind && <span className="block text-center text-[0.68rem] text-sky-200/80">{kind}</span>}
        {preview && <span className="block text-center text-[0.68rem] text-white/60">Clique para ver da poltrona</span>}
      </div>
    </Html>
  )
}
