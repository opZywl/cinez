import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { useFrame, useThree } from '@react-three/fiber'
import { edgesOf, seatShots, wideOverview, type Insets, type Shot } from './framing'
import { useLayout, type Vec3 } from './layout'
import { useScene } from './sceneStore'

const BEHIND: Vec3 = [0, 0.625, 1]
const REACH = { overview: 0.42, pov: 1.1 }

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function introShot({ pos, target, fov }: Shot): Shot {
  const back = (i: number) => target[i] + (pos[i] - target[i]) * 1.16
  return { pos: [back(0), back(1), back(2)], target, fov }
}

export function CameraRig({ insets }: { insets: Insets }) {
  const layout = useLayout()
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const { top, right, bottom, left } = insets
  const aspect = width / Math.max(1, height)
  const overview = useMemo(
    () => wideOverview(layout, BEHIND, aspect, edgesOf({ top, right, bottom, left }, width, height)),
    [layout, aspect, width, height, top, right, bottom, left],
  )
  const zoom = useScene((s) => s.zoom)
  const dom = useThree((s) => s.gl.domElement)
  const mode = useScene((s) => s.mode)
  const focusSeat = useScene((s) => s.focusSeat)
  const setMode = useScene((s) => s.setMode)
  const seated = useMemo(() => {
    const seat = focusSeat ? layout.byId.get(focusSeat) : undefined
    return seat ? seatShots(layout, seat, aspect) : null
  }, [layout, focusSeat, aspect])

  const rig = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; lens: { fov: number } }>(null!)
  if (!rig.current) {
    const start = introShot(overview)
    rig.current = { pos: new THREE.Vector3(...start.pos), target: new THREE.Vector3(...start.target), lens: { fov: start.fov } }
  }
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
      l.tYaw += (e.clientX - lx) * (m === 'pov' ? 0.0035 : 0.003)
      if (m === 'pov') l.tPitch -= (e.clientY - ly) * 0.0025
      l.tYaw = THREE.MathUtils.clamp(l.tYaw, -REACH[m], REACH[m])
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
    const { pos, target, lens } = rig.current
    const tl = gsap.timeline({ defaults: { overwrite: 'auto', ease: 'power3.inOut' } }).timeScale(calm ? 100 : 1)
    const fly = (shot: Shot, duration: number) => {
      tl.to(pos, { x: shot.pos[0], y: shot.pos[1], z: shot.pos[2], duration })
      tl.to(target, { x: shot.target[0], y: shot.target[1], z: shot.target[2], duration }, '<')
      tl.to(lens, { fov: shot.fov, duration }, '<')
    }
    const l = look.current
    if (mode !== 'pov') {
      l.tYaw = 0
      l.tPitch = 0
    }

    if (mode === 'intro') {
      const start = introShot(overview)
      pos.set(...start.pos)
      target.set(...start.target)
      lens.fov = start.fov
      fly(overview, 1.5)
      tl.call(() => setMode('overview'))
    } else if (mode === 'overview') {
      fly(overview, 1.15)
    } else if (!seated) {
      tl.call(() => setMode('overview'))
    } else if (mode === 'focus') {
      fly(seated.close, 0.95)
      fly(seated.pov, 1.05)
      tl.call(() => setMode('pov'))
    } else if (pos.distanceTo(new THREE.Vector3(...seated.pov.pos)) > 0.05 || Math.abs(lens.fov - seated.pov.fov) > 0.05) {
      fly(seated.pov, mode === 'show' ? 1.8 : 1.05)
    }
    return () => {
      tl.kill()
    }
  }, [mode, seated, setMode, overview, calm])

  const dir = useRef(new THREE.Vector3())
  const tmp = useRef(new THREE.Vector3())
  useFrame((state, dt) => {
    const { pos, target, lens } = rig.current
    const l = look.current
    const camera = state.camera as THREE.PerspectiveCamera
    const k = calm ? 1 : 1 - Math.exp(-dt * 8)
    if (Math.abs(lens.fov - camera.fov) > 0.001) {
      camera.fov = lens.fov
      camera.updateProjectionMatrix()
    }
    l.tZoom = mode === 'overview' ? zoom : 1
    l.yaw += (l.tYaw - l.yaw) * k
    l.pitch += (l.tPitch - l.pitch) * k
    l.zoom += (l.tZoom - l.zoom) * k
    const px = calm ? 0 : state.pointer.x
    const py = calm ? 0 : state.pointer.y

    if (mode === 'pov' || mode === 'show') {
      camera.position.copy(pos)
      const d = dir.current.copy(target).sub(pos)
      const len = d.length()
      d.applyAxisAngle(THREE.Object3D.DEFAULT_UP, l.yaw + (mode === 'pov' ? -px * 0.03 : 0))
      d.y += (l.pitch + (mode === 'pov' ? py * 0.02 : 0)) * len
      camera.lookAt(tmp.current.copy(pos).add(d))
      return
    }
    const rel = tmp.current.copy(pos).sub(target)
    rel.multiplyScalar(l.zoom)
    rel.applyAxisAngle(THREE.Object3D.DEFAULT_UP, l.yaw + (mode === 'overview' ? px * 0.03 : 0))
    camera.position.copy(target).add(rel)
    if (mode === 'overview') camera.position.y += py * 0.3 * layout.scale
    camera.lookAt(target)
  })

  return null
}
