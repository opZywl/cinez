import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { floorAt, rowZ, useLayout, type Layout } from './layout'
import { roomMood, type RoomMood } from './roomMood'
import { sceneLevel } from './sceneStore'
import { Velvet } from './Velvet'
import { coneTexture } from './textures'

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

function merge(list: THREE.BufferGeometry[]) {
  const m = mergeGeometries(list)!
  list.forEach((g) => g.dispose())
  return m
}

const sconcesOf = (layout: Layout) =>
  layout.sconces.flatMap((z) => [-1, 1].map((side) => ({ side, z, y: floorAt(layout, z) + 3.6 })))

function segments(halfWidth: number, aisles: Layout['aisles']) {
  const cuts = [...aisles].sort((a, b) => a.x - b.x)
  const list: [number, number][] = []
  let from = -halfWidth
  for (const a of cuts) {
    if (a.x - a.half > from + 0.01) list.push([from, a.x - a.half])
    from = Math.max(from, a.x + a.half)
  }
  if (halfWidth > from + 0.01) list.push([from, halfWidth])
  return list
}

function buildRoom(layout: Layout) {
  const { room, screen, aisles, rowDepth: D, rowRise: R, firstRowZ, lines } = layout
  const W = room.halfWidth
  const length = room.back - room.front
  const mid = (room.front + room.back) / 2
  const sconces = sconcesOf(layout)
  const stepsList: THREE.BufferGeometry[] = []
  const ledList: THREE.BufferGeometry[] = []
  const trim: THREE.BufferGeometry[] = []
  const runner: THREE.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    for (const offset of [0, 0.13]) {
      trim.push(box(0.055, 0.07, length, side * (W - 0.04), room.height - 1.82 + offset, mid))
    }
    ledList.push(box(0.06, 0.035, length, side * (W - 0.04), room.height - 1.75, mid))
    trim.push(box(1.02, 0.15, 0.44, side * (W - 0.46), screen.y - 0.75, -0.48))
  }
  for (const y of [screen.y - screen.height / 2 - 0.39, screen.y + screen.height / 2 + 0.41]) {
    trim.push(box(screen.width + 0.85, 0.07, 0.09, 0, y, screen.z + 0.04))
    ledList.push(box(screen.width + 0.85, 0.025, 0.04, 0, y + 0.02, screen.z + 0.1))
  }
  for (const light of sconces) {
    const x = light.side * (W - 0.18)
    trim.push(box(0.19, 1.4, 0.45, x, light.y, light.z))
    for (const z of [-0.15, 0, 0.15]) {
      ledList.push(box(0.05, z === 0 ? 1.14 : 0.84, 0.075, x - light.side * 0.11, light.y, light.z + z))
    }
    for (const sign of [-1, 1]) {
      trim.push(box(0.04, room.height - 2.4, 0.035, x, (room.height - 2.4) / 2, light.z + sign * 1.88))
    }
  }

  const blocks = segments(W, aisles)
  for (let i = 1; i < lines; i++) {
    const h = i * R
    const z = rowZ(layout, i)
    for (const [a, b] of blocks) stepsList.push(box(b - a, h, D, (a + b) / 2, h / 2, z))
    for (const side of [-1, 1]) {
      ledList.push(box(0.48, 0.022, 0.045, side * (W - 0.65), h + 0.01, z - D / 2 + 0.02))
    }
    for (const aisle of aisles) {
      const A = aisle.half
      stepsList.push(box(A * 2, h - R / 2, D / 2, aisle.x, (h - R / 2) / 2, z - D / 4))
      stepsList.push(box(A * 2, h, D / 2, aisle.x, h / 2, z + D / 4))
      for (const step of [0, 1]) {
        const y = h - (step * R) / 2
        const center = z + ((step ? -1 : 1) * D) / 4
        runner.push(box(A * 2 - 0.14, 0.02, D / 2, aisle.x, y + 0.012, center))
        for (const side of [-1, 1]) {
          trim.push(box(0.035, 0.012, D / 2, aisle.x + side * (A - 0.15), y + 0.025, center))
          ledList.push(box(0.29, 0.04, 0.035, aisle.x + side * (A - 0.25), y + 0.015, center - D / 4))
        }
      }
    }
  }
  const lastH = (lines - 1) * R
  const backDepth = room.back - (rowZ(layout, lines - 1) + D / 2)
  stepsList.push(box(W * 2, Math.max(lastH, 0.001), backDepth, 0, lastH / 2, room.back - backDepth / 2))

  const z0 = firstRowZ - D / 2
  const z1 = rowZ(layout, lines - 1) + D / 2
  const len = Math.hypot(z1 - z0, lastH)
  const angle = Math.atan2(lastH, z1 - z0)
  const struct: THREE.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    const rail = new THREE.BoxGeometry(0.06, 0.06, len)
    rail.rotateX(-angle)
    rail.translate(side * (W - 0.12), 1.0 + lastH / 2, (z0 + z1) / 2)
    struct.push(rail)
    const strip = new THREE.BoxGeometry(0.03, 0.012, len)
    strip.rotateX(-angle)
    strip.translate(side * (W - 0.12), 0.965 + lastH / 2, (z0 + z1) / 2)
    ledList.push(strip)
  }

  for (let z = room.front + 1.6; z < room.back; z += 2) {
    for (const side of [-1, 1]) {
      struct.push(box(0.22, room.height, 0.14, side * (W - 0.11), room.height / 2, z + 1.6))
    }
  }
  for (const s of sconces) struct.push(box(0.08, 0.36, 0.16, s.side * (W - 0.04), s.y, s.z))
  struct.push(box(screen.width + 0.6, screen.height + 0.6, 0.1, 0, screen.y, screen.z - 0.06))

  return {
    structure: merge(struct),
    steps: merge(stepsList),
    leds: merge(ledList),
    brass: merge(trim),
    aisle: runner.length ? merge(runner) : null,
  }
}

export function Room({ mood = roomMood() }: { mood?: RoomMood }) {
  const layout = useLayout()
  const { room, firstRowZ, rowDepth } = layout
  const { structure, steps, leds, brass, aisle } = useMemo(() => buildRoom(layout), [layout])

  const ledMat = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(() => {
    ledMat.current.color.set(mood.led).multiplyScalar(0.2 + sceneLevel.lights * 0.68)
  })

  const W = room.halfWidth
  const L = room.back - room.front
  const midZ = (room.back + room.front) / 2

  return (
    <group>
      <mesh position={[0, 0, (room.front + firstRowZ) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[W * 2, firstRowZ - room.front + rowDepth]} />
        <meshStandardMaterial color="#1b1517" roughness={0.95} />
      </mesh>
      <mesh geometry={steps}>
        <meshStandardMaterial color="#201a1c" roughness={0.92} />
      </mesh>

      <mesh position={[-W, room.height / 2, midZ]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[L, room.height]} />
        <meshStandardMaterial color={mood.wall} roughness={0.85} />
      </mesh>
      <mesh position={[W, room.height / 2, midZ]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[L, room.height]} />
        <meshStandardMaterial color={mood.wall} roughness={0.85} />
      </mesh>
      <mesh position={[0, room.height, midZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[W * 2, L]} />
        <meshStandardMaterial color="#0d0b0b" roughness={1} />
      </mesh>
      <mesh position={[0, room.height / 2, room.front]}>
        <planeGeometry args={[W * 2, room.height]} />
        <meshStandardMaterial color="#0a0909" roughness={1} />
      </mesh>
      <mesh position={[0, room.height / 2, room.back]} rotation-y={Math.PI}>
        <planeGeometry args={[W * 2, room.height]} />
        <meshStandardMaterial color="#141112" roughness={1} />
      </mesh>
      <mesh position={[0, room.height - 1.6, room.back - 0.02]} rotation-y={Math.PI}>
        <planeGeometry args={[0.9, 0.5]} />
        <meshBasicMaterial color="#fff2dc" toneMapped={false} />
      </mesh>

      <Velvet color={mood.velvet} />
      <SconceGlows color={mood.light} />
      {aisle && (
        <mesh geometry={aisle}>
          <meshStandardMaterial color="#791129" roughness={1} />
        </mesh>
      )}
      <mesh geometry={brass}>
        <meshStandardMaterial color="#c58646" metalness={0.52} roughness={0.42} />
      </mesh>
      <mesh geometry={structure}>
        <meshStandardMaterial color="#1a1516" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh geometry={leds}>
        <meshBasicMaterial ref={ledMat} toneMapped={false} />
      </mesh>

    </group>
  )
}

function SconceGlows({ color }: { color: string }) {
  const layout = useLayout()
  const ref = useRef<THREE.InstancedMesh>(null!)
  const map = useMemo(() => coneTexture(), [])
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.8, 3.4)
    g.translate(0, 1.7, 0)
    return g
  }, [])
  const sconces = useMemo(() => sconcesOf(layout), [layout])
  const count = sconces.length * 2

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    let i = 0
    for (const s of sconces) {
      for (const dir of [1, -1]) {
        o.position.set(s.side * (layout.room.halfWidth - 0.05), s.y + dir * 0.54, s.z)
        o.rotation.set(0, (-s.side * Math.PI) / 2, dir === 1 ? 0 : Math.PI)
        o.scale.set(1, dir === 1 ? 1 : 0.8, 1)
        o.updateMatrix()
        ref.current.setMatrixAt(i++, o.matrix)
      }
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [sconces, layout])

  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(() => {
    mat.current.opacity = 0.15 + sceneLevel.lights * 0.85
  })

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshBasicMaterial
        ref={mat}
        map={map}
        color={color}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
