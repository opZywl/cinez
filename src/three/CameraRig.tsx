import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { useFrame, useThree } from '@react-three/fiber'
import { SCREEN, SEAT_BY_ID } from './layout'
import { useScene, type SceneMode } from './sceneStore'

type V = [number, number, number]

const SHOTS = {
  intro: { pos: [0, 34, 13] as V, target: [0, 0, 12.6] as V },
  overview: { pos: [0, 15.2, 31] as V, target: [0, 3.6, 9.4] as V },
}

const screenCenter: V = [0, SCREEN.y - 0.15, SCREEN.z]

function seatShots(id: string) {
  const s = SEAT_BY_ID.get(id)!
  const [x, y, z] = s.position
  return {
    close: { pos: [x + 1.5, y + 1.7, z - 2.3] as V, target: [x, y + 0.55, z] as V },
    pov: { pos: [x, y + 1.18, z + 0.18] as V, target: screenCenter },
  }
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const dom = useThree((s) => s.gl.domElement)
  const mode = useScene((s) => s.mode)
  const focusSeat = useScene((s) => s.focusSeat)
  const setMode = useScene((s) => s.setMode)

  const pos = useRef(new THREE.Vector3(...SHOTS.intro.pos))
  const target = useRef(new THREE.Vector3(...SHOTS.intro.target))
  const look = useRef({ yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, zoom: 1, tZoom: 1 })
  const modeRef = useRef<SceneMode>(mode)
  modeRef.current = mode

  useEffect(() => {
    let down = false
    let lx = 0
    let ly = 0
    const onDown = (e: PointerEvent) => {
      down = true
      lx = e.clientX
      ly = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      const m = modeRef.current
      if (m !== 'overview' && m !== 'pov') return
      const l = look.current
      l.tYaw += (e.clientX - lx) * (m === 'pov' ? 0.0035 : 0.004)
      if (m === 'pov') l.tPitch -= (e.clientY - ly) * 0.0025
      const maxYaw = m === 'pov' ? 1.1 : 0.75
      l.tYaw = THREE.MathUtils.clamp(l.tYaw, -maxYaw, maxYaw)
      l.tPitch = THREE.MathUtils.clamp(l.tPitch, -0.35, 0.3)
      lx = e.clientX
      ly = e.clientY
    }
    const onUp = () => (down = false)
    const onWheel = (e: WheelEvent) => {
      if (modeRef.current !== 'overview') return
      look.current.tZoom = THREE.MathUtils.clamp(look.current.tZoom + e.deltaY * 0.0008, 0.55, 1.15)
    }
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    dom.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      dom.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      dom.removeEventListener('wheel', onWheel)
    }
  }, [dom])

  useEffect(() => {
    const p = pos.current
    const t = target.current
    const fly = (tl: gsap.core.Timeline, shot: { pos: V; target: V }, duration: number, at?: number | string) => {
      tl.to(p, { x: shot.pos[0], y: shot.pos[1], z: shot.pos[2], duration, ease: 'power3.inOut' }, at)
      tl.to(t, { x: shot.target[0], y: shot.target[1], z: shot.target[2], duration, ease: 'power3.inOut' }, '<')
    }
    const speed = reduceMotion() ? 0.01 : 1
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } }).timeScale(1 / speed)
    const l = look.current
    if (mode !== 'pov') {
      l.tYaw = 0
      l.tPitch = 0
    }

    if (mode === 'intro') {
      p.set(...SHOTS.intro.pos)
      t.set(...SHOTS.intro.target)
      fly(tl, SHOTS.overview, 2.8, 0.3)
      tl.call(() => setMode('overview'))
    } else if (mode === 'overview') {
      l.tZoom = 1
      fly(tl, SHOTS.overview, 1.8)
    } else if (mode === 'focus' && focusSeat) {
      const s = seatShots(focusSeat)
      fly(tl, s.close, 1.6)
      fly(tl, s.pov, 1.7, '+=0.35')
      tl.call(() => setMode('pov'))
    } else if ((mode === 'pov' || mode === 'show') && focusSeat) {
      const s = seatShots(focusSeat)
      if (p.distanceTo(new THREE.Vector3(...s.pov.pos)) > 0.05) fly(tl, s.pov, mode === 'show' ? 2.6 : 1.6)
    }
    return () => {
      tl.kill()
    }
  }, [mode, focusSeat, setMode])

  const dir = useRef(new THREE.Vector3())
  const tmp = useRef(new THREE.Vector3())
  useFrame((state, dt) => {
    const l = look.current
    const k = 1 - Math.exp(-dt * 6)
    l.yaw += (l.tYaw - l.yaw) * k
    l.pitch += (l.tPitch - l.pitch) * k
    l.zoom += (l.tZoom - l.zoom) * k
    const m = modeRef.current
    const px = state.pointer.x
    const py = state.pointer.y

    if (m === 'overview' || m === 'intro' || m === 'focus') {
      const rel = tmp.current.copy(pos.current).sub(target.current)
      if (m === 'overview') rel.multiplyScalar(l.zoom)
      rel.applyAxisAngle(THREE.Object3D.DEFAULT_UP, l.yaw + (m === 'overview' ? px * 0.04 : 0))
      camera.position.copy(target.current).add(rel)
      if (m === 'overview') camera.position.y += py * 0.4
      camera.lookAt(target.current)
    } else {
      camera.position.copy(pos.current)
      const d = dir.current.copy(target.current).sub(pos.current)
      const len = d.length()
      d.applyAxisAngle(THREE.Object3D.DEFAULT_UP, l.yaw + (m === 'pov' ? -px * 0.03 : 0))
      d.y += (l.pitch + (m === 'pov' ? py * 0.02 : 0)) * len
      camera.lookAt(tmp.current.copy(pos.current).add(d))
    }
  })

  return null
}
