import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { useFrame, useThree } from '@react-three/fiber'
import { SCREEN, SEAT_BY_ID } from './layout'
import { useScene } from './sceneStore'

type V = [number, number, number]

const intro = { pos: [0, 27, 25] as V, target: [0, 3, 12] as V }

function overviewShot(aspect: number) {
  // Aumenta o ângulo de cima em retrato para manter as laterais da fila J visíveis.
  const portrait = THREE.MathUtils.smoothstep(1.45 - aspect, 0, 0.85)
  const pos: V = [0, 15 + 8 * portrait, 27.5 + portrait]
  const target: V = [0, 3.8 + 1.6 * portrait, 11.8 + portrait]
  const depth = new THREE.Vector3(...pos).sub(new THREE.Vector3(...target)).normalize()
  const nearRow = depth.y * (pos[1] - 5.3) + depth.z * (pos[2] - 19.8)
  const fitWidth = 2 * THREE.MathUtils.radToDeg(Math.atan(7.35 / (nearRow * aspect)))
  return { pos, target, fov: Math.max(47, fitWidth) }
}

const screenCenter: V = [0, SCREEN.y - 0.15, SCREEN.z]

function seatShots(id: string) {
  const s = SEAT_BY_ID.get(id)!
  const [x, y, z] = s.position
  return {
    close: { pos: [x * 0.94, y + 2.45, z + 1.75] as V, target: [x * 0.65, y + 1.15, z - 3.2] as V },
    pov: { pos: [x, y + 1.22, z + 0.1] as V, target: screenCenter },
  }
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function CameraRig() {
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  const overview = useMemo(() => overviewShot(aspect), [aspect])
  const zoom = useScene((s) => s.zoom)
  const dom = useThree((s) => s.gl.domElement)
  const mode = useScene((s) => s.mode)
  const focusSeat = useScene((s) => s.focusSeat)
  const setMode = useScene((s) => s.setMode)

  const pos = useRef(new THREE.Vector3(...intro.pos))
  const target = useRef(new THREE.Vector3(...intro.target))
  const look = useRef({ yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, zoom: 1, tZoom: 1 })
  const calm = useMemo(() => reduceMotion(), [])

  useEffect(() => {
    let down = false
    let lx = 0
    let ly = 0
    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary) return
      down = true
      lx = e.clientX
      ly = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      const m = useScene.getState().mode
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
    const onUp = () => { down = false }
    const onWheel = (e: WheelEvent) => {
      const scene = useScene.getState()
      if (scene.mode === 'overview') scene.setZoom(scene.zoom + e.deltaY * 0.0008)
    }
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    dom.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      dom.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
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
    const speed = calm ? 0.01 : 1
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } }).timeScale(1 / speed)
    const l = look.current
    if (mode !== 'pov') {
      l.tYaw = 0
      l.tPitch = 0
    }

    if (mode === 'intro') {
      p.set(...intro.pos)
      t.set(...intro.target)
      fly(tl, overview, 1.4)
      tl.call(() => setMode('overview'))
    } else if (mode === 'overview') {
      fly(tl, overview, 1.15)
    } else if (mode === 'focus' && focusSeat) {
      const s = seatShots(focusSeat)
      fly(tl, s.close, 0.95)
      fly(tl, s.pov, 1.05)
      tl.call(() => setMode('pov'))
    } else if ((mode === 'pov' || mode === 'show') && focusSeat) {
      const s = seatShots(focusSeat)
      if (p.distanceTo(new THREE.Vector3(...s.pov.pos)) > 0.05) fly(tl, s.pov, mode === 'show' ? 1.8 : 1.05)
    }
    return () => {
      tl.kill()
    }
  }, [mode, focusSeat, setMode, overview, calm])

  const dir = useRef(new THREE.Vector3())
  const tmp = useRef(new THREE.Vector3())
  useFrame((state, dt) => {
    const l = look.current
    const camera = state.camera as THREE.PerspectiveCamera
    const k = calm ? 1 : 1 - Math.exp(-dt * 8)
    const inside = mode === 'pov' || mode === 'show'
    const fov = inside ? THREE.MathUtils.clamp(48 / aspect, 48, 82) : overview.fov
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov += (fov - camera.fov) * k
      camera.updateProjectionMatrix()
    }
    l.tZoom = mode === 'overview' ? zoom : 1
    l.yaw += (l.tYaw - l.yaw) * k
    l.pitch += (l.tPitch - l.pitch) * k
    l.zoom += (l.tZoom - l.zoom) * k
    const m = mode
    const px = calm ? 0 : state.pointer.x
    const py = calm ? 0 : state.pointer.y

    if (m === 'overview' || m === 'intro' || m === 'focus') {
      const rel = tmp.current.copy(pos.current).sub(target.current)
      rel.multiplyScalar(l.zoom)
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
