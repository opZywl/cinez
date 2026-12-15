import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SEAT_KINDS } from '../data/seats'
import { useLayout, type SeatKind } from './layout'
import { seatFit, seatForm, type RoomMood, type SeatForm } from './roomMood'
import { useScene } from './sceneStore'

const COLORS = {
  occupied: new THREE.Color('#302931'),
  blocked: new THREE.Color('#1c1718'),
  selected: new THREE.Color('#ffbb42'),
}

const WHITE = new THREE.Color('#ffffff')
const KIND = Object.fromEntries(
  Object.entries(SEAT_KINDS).map(([kind, info]) => {
    const base = new THREE.Color(info.color)
    const hover = kind === 'comum' ? new THREE.Color('#e0566a') : base.clone().lerp(WHITE, 0.28)
    return [kind, { base, hover }]
  }),
) as Record<SeatKind, { base: THREE.Color; hover: THREE.Color }>

type Vec3 = [number, number, number]

function part(source: THREE.BufferGeometry, tint: number, pos: Vec3, rotX = 0) {
  const geo = source.index ? source.toNonIndexed() : source
  if (rotX) geo.rotateX(rotX)
  geo.translate(...pos)
  const colors = new Float32Array(geo.attributes.position.count * 3).fill(tint)
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geo
}

function buildChair(width: number, heads: 1 | 2, podium: boolean, segments: number) {
  const lean = 0.2
  const y0 = podium ? 0.16 : 0
  const arm = width * 0.46
  const parts = [
    part(new RoundedBoxGeometry(width, 0.24, 0.82, segments, 0.04), 0.28, [0, y0 + 0.12, 0]),
    part(new RoundedBoxGeometry(width * 0.78, 0.2, 0.66, segments, 0.08), 1, [0, y0 + 0.34, -0.03]),
    part(new RoundedBoxGeometry(width * 0.9, 0.96, 0.245, segments, 0.115), 1, [0, y0 + 0.8, 0.31], lean),
    part(new RoundedBoxGeometry(width * 0.7, 0.54, 0.055, 1, 0.025), 0.78, [0, y0 + 0.85, 0.431], lean),
    part(new RoundedBoxGeometry(width * 0.7, 0.55, 0.12, 1, 0.06), 1.08, [0, y0 + 0.84, 0.186], lean),
    part(new RoundedBoxGeometry(width * 0.8, 0.018, 0.18, 1, 0.008), 0.42, [0, y0 + 1.16, 0.392], lean),
    part(new RoundedBoxGeometry(width * 0.75, 0.2, 0.07, segments, 0.03), 0.85, [0, y0 + 0.27, -0.37]),
    part(new RoundedBoxGeometry(0.13, 0.22, 0.8, segments, 0.05), 0.4, [-arm, y0 + 0.55, 0]),
    part(new RoundedBoxGeometry(0.13, 0.22, 0.8, segments, 0.05), 0.4, [arm, y0 + 0.55, 0]),
    part(new THREE.CylinderGeometry(0.045, 0.04, 0.02, 14), 0.05, [-arm, y0 + 0.665, -0.27]),
    part(new THREE.CylinderGeometry(0.045, 0.04, 0.02, 14), 0.05, [arm, y0 + 0.665, -0.27]),
  ]
  if (heads === 1) {
    parts.push(part(new RoundedBoxGeometry(width * 0.8, 0.24, 0.235, segments, 0.085), 1.1, [0, y0 + 1.275, 0.395], lean))
  } else {
    for (const side of [-1, 1]) {
      parts.push(part(new RoundedBoxGeometry(width * 0.34, 0.24, 0.235, segments, 0.06), 1.1, [side * width * 0.24, y0 + 1.275, 0.395], lean))
    }
  }
  if (podium) parts.push(part(new RoundedBoxGeometry(width + 0.18, 0.14, 0.98, 1, 0.03), 0.22, [0, 0.07, 0.02]))
  const merged = mergeGeometries(parts)!
  parts.forEach((p) => p.dispose())
  const indexed = mergeVertices(merged)
  merged.dispose()
  return indexed
}

function buildBay() {
  const parts = [
    part(new RoundedBoxGeometry(0.9, 0.05, 0.78, 1, 0.02), 0.34, [0, 0.04, 0]),
    part(new RoundedBoxGeometry(0.07, 0.42, 0.07, 1, 0.02), 0.5, [-0.34, 0.24, 0.28]),
    part(new RoundedBoxGeometry(0.07, 0.42, 0.07, 1, 0.02), 0.5, [0.34, 0.24, 0.28]),
    part(new RoundedBoxGeometry(0.75, 0.05, 0.07, 1, 0.02), 0.55, [0, 0.44, 0.28]),
  ]
  const merged = mergeGeometries(parts)!
  parts.forEach((p) => p.dispose())
  const indexed = mergeVertices(merged)
  merged.dispose()
  return indexed
}

const HIT: Record<SeatForm, [number, number, number]> = {
  poltrona: [0.86, 1.4, 0.9],
  namoradeira: [1.4, 1.4, 0.95],
  larga: [1.15, 1.4, 0.9],
  cadeira: [0.95, 0.55, 0.85],
  dbox: [0.9, 1.55, 0.95],
}

interface Props {
  occupied: Set<string>
  blocked: Set<string>
  selected: string[]
  interactive: boolean
  mood: RoomMood
  onSeatClick?: (id: string) => void
}

export function Seats({ occupied, blocked, selected, interactive, mood, onSeatClick }: Props) {
  const { seats } = useLayout()
  const coarse = seats.length > 250
  const geometry = useMemo(() => ({
    poltrona: buildChair(0.8, 1, false, coarse ? 1 : 2),
    namoradeira: buildChair(1.32, 2, false, coarse ? 1 : 2),
    larga: buildChair(1.08, 1, false, coarse ? 1 : 2),
    cadeira: buildBay(),
    dbox: buildChair(0.8, 1, true, coarse ? 1 : 2),
  }), [coarse])
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry])
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.68,
        clearcoat: 0.1,
        clearcoatRoughness: 0.45,
        sheen: 0.19,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color('#ff8f80'),
      }),
    [],
  )
  const groups = useMemo(() => {
    const map = new Map<SeatForm, typeof seats>()
    for (const seat of seats) {
      const form = seatForm(seat.kind, mood)
      const list = map.get(form) ?? []
      list.push(seat)
      map.set(form, list)
    }
    return [...map]
  }, [seats, mood])
  return (
    <group>
      {groups.map(([form, list]) => (
        <SeatCluster
          key={form}
          form={form}
          seats={list}
          geometry={geometry[form]}
          material={material}
          occupied={occupied}
          blocked={blocked}
          selected={selected}
          interactive={interactive}
          mood={mood}
          onSeatClick={onSeatClick}
        />
      ))}
    </group>
  )
}

function SeatCluster({ form, seats, geometry, material, occupied, blocked, selected, interactive, mood, onSeatClick }: {
  form: SeatForm
  seats: ReturnType<typeof useLayout>['seats']
  geometry: THREE.BufferGeometry
  material: THREE.Material
  occupied: Set<string>
  blocked: Set<string>
  selected: string[]
  interactive: boolean
  mood: RoomMood
  onSeatClick?: (id: string) => void
}) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const hitMesh = useRef<THREE.InstancedMesh>(null!)
  const paints = useMemo(
    () =>
      seats.map((seat) => {
        const fit = seatFit(seat.kind, mood)
        const base = fit.color ? new THREE.Color(fit.color) : KIND[seat.kind].base.clone()
        return { fit, base, hover: base.clone().lerp(WHITE, 0.28) }
      }),
    [seats, mood],
  )
  const colors = useMemo(() => paints.map((paint) => paint.base.clone()), [paints])
  const lifts = useRef(new Float32Array(seats.length))
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const setHovered = useScene((s) => s.setHovered)
  const hoveredRef = useRef<string | null>(null)
  useLayoutEffect(() => useScene.subscribe((s) => (hoveredRef.current = s.hovered)), [])

  useLayoutEffect(() => {
    lifts.current = new Float32Array(seats.length)
    seats.forEach((s, i) => {
      const fit = paints[i].fit
      dummy.position.set(s.position[0], s.position[1] + fit.lift, s.position[2])
      dummy.scale.set(fit.x, fit.y, fit.z)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      dummy.position.y += (form === 'cadeira' ? 0.28 : 0.74) * fit.y
      dummy.position.z += 0.06
      dummy.updateMatrix()
      hitMesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i, colors[i])
    })
    mesh.current.instanceMatrix.needsUpdate = true
    hitMesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [seats, colors, dummy, paints, form])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 9)
    let dirtyColor = false
    let dirtyMatrix = false
    const hovered = hoveredRef.current
    const lift = lifts.current
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i]
      const isSel = selectedSet.has(s.id)
      const isOcc = !isSel && occupied.has(s.id)
      const isBlk = !isSel && !isOcc && blocked.has(s.id)
      const isHov = interactive && hovered === s.id && !isOcc && !isBlk
      const paint = paints[i]
      const target = isSel ? COLORS.selected : isOcc ? COLORS.occupied : isBlk ? COLORS.blocked : isHov ? paint.hover : paint.base
      const c = colors[i]
      if (Math.abs(c.r - target.r) + Math.abs(c.g - target.g) + Math.abs(c.b - target.b) > 0.002) {
        c.lerp(target, k)
        mesh.current.setColorAt(i, c)
        dirtyColor = true
      }
      const tl = isSel ? 0.05 : isHov ? 0.03 : 0
      if (Math.abs(lift[i] - tl) > 0.0005) {
        lift[i] += (tl - lift[i]) * k
        const fit = paint.fit
        const grown = 1 + lift[i] * 0.6
        dummy.position.set(s.position[0], s.position[1] + fit.lift + lift[i], s.position[2])
        dummy.scale.set(fit.x * grown, fit.y * grown, fit.z)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
        dirtyMatrix = true
      }
    }
    if (dirtyColor && mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    if (dirtyMatrix) mesh.current.instanceMatrix.needsUpdate = true
  })

  const seatAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? null : seats[e.instanceId] ?? null)
  const unavailable = (id: string) => occupied.has(id) || blocked.has(id)
  const [hx, hy, hz] = HIT[form]

  return (
    <group>
      <instancedMesh ref={mesh} args={[geometry, material, seats.length]} frustumCulled={false} />
      <instancedMesh
        ref={hitMesh}
        args={[undefined, undefined, seats.length]}
        visible={interactive}
        onPointerMove={(e) => {
          if (!interactive || useScene.getState().mode !== 'overview') return
          e.stopPropagation()
          const s = seatAt(e)
          if (s && hoveredRef.current !== s.id) setHovered(s.id)
          document.body.style.cursor = s && (!unavailable(s.id) || useScene.getState().preview) ? 'pointer' : 'not-allowed'
        }}
        onPointerOut={() => {
          setHovered(null)
          document.body.style.cursor = ''
        }}
        onClick={(e) => {
          if (!interactive || useScene.getState().mode !== 'overview') return
          e.stopPropagation()
          if (e.delta > 6) return
          const s = seatAt(e)
          document.body.style.cursor = ''
          if (s) onSeatClick?.(s.id)
        }}
      >
        <boxGeometry args={[hx, hy, hz]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
    </group>
  )
}
