import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AISLE_HALF, FIRST_ROW_Z, ROOM, ROWS, ROW_DEPTH, ROW_RISE, SCREEN, floorAt, rowZ } from './layout'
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

const LED = new THREE.Color('#ffc17f')
const SCONCE = new THREE.Color('#ffc58a')

const SCONCES = [5.4, 9.4, 13.4, 17.4].flatMap((z) =>
  [-1, 1].map((side) => ({ side, z, y: floorAt(z) + 3.6 })),
)

export function Room() {
  const { structure, steps, leds, brass, aisle } = useMemo(() => {
    const W = ROOM.halfWidth
    const A = AISLE_HALF
    const stepsList: THREE.BufferGeometry[] = []
    const ledList: THREE.BufferGeometry[] = []
    const trim: THREE.BufferGeometry[] = []
    const runner: THREE.BufferGeometry[] = []
    for (const side of [-1, 1]) {
      for (const offset of [0, 0.13]) {
        trim.push(box(0.055, 0.07, ROOM.back - ROOM.front, side * (W - 0.04), 9.18 + offset, (ROOM.front + ROOM.back) / 2))
      }
      ledList.push(box(0.06, 0.035, ROOM.back - ROOM.front, side * (W - 0.04), 9.25, (ROOM.front + ROOM.back) / 2))
      trim.push(box(1.02, 0.15, 0.44, side * 7.54, 3.95, -0.48))
    }
    for (const y of [1.59, 7.83]) {
      trim.push(box(13.85, 0.07, 0.09, 0, y, SCREEN.z + 0.04))
      ledList.push(box(13.85, 0.025, 0.04, 0, y + 0.02, SCREEN.z + 0.1))
    }
    for (const light of SCONCES) {
      const x = light.side * (W - 0.18)
      trim.push(box(0.19, 1.4, 0.45, x, light.y, light.z))
      for (const z of [-0.15, 0, 0.15]) {
        ledList.push(box(0.05, z === 0 ? 1.14 : 0.84, 0.075, x - light.side * 0.11, light.y, light.z + z))
      }
      for (const sign of [-1, 1]) {
        trim.push(box(0.04, 8.6, 0.035, x, 4.3, light.z + sign * 1.88))
      }
    }

    for (let i = 1; i < ROWS.length; i++) {
      const h = i * ROW_RISE
      const z = rowZ(i)
      for (const side of [-1, 1]) {
        const pw = W - A
        const px = side * (A + pw / 2)
        stepsList.push(box(pw, h, ROW_DEPTH, px, h / 2, z))
        ledList.push(box(0.48, 0.022, 0.045, side * (W - 0.65), h + 0.01, z - ROW_DEPTH / 2 + 0.02))
      }
      stepsList.push(box(A * 2, h - ROW_RISE / 2, ROW_DEPTH / 2, 0, (h - ROW_RISE / 2) / 2, z - ROW_DEPTH / 4))
      stepsList.push(box(A * 2, h, ROW_DEPTH / 2, 0, h / 2, z + ROW_DEPTH / 4))
      for (const step of [0, 1]) {
        const y = h - step * ROW_RISE / 2
        const center = z + (step ? -1 : 1) * ROW_DEPTH / 4
        runner.push(box(1.46, 0.02, ROW_DEPTH / 2, 0, y + 0.012, center))
        for (const side of [-1, 1]) {
          trim.push(box(0.035, 0.012, ROW_DEPTH / 2, side * 0.65, y + 0.025, center))
          ledList.push(box(0.29, 0.04, 0.035, side * 0.55, y + 0.015, center - ROW_DEPTH / 4))
        }
      }
    }
    const lastH = (ROWS.length - 1) * ROW_RISE
    const backDepth = ROOM.back - (rowZ(ROWS.length - 1) + ROW_DEPTH / 2)
    stepsList.push(box(W * 2, lastH, backDepth, 0, lastH / 2, ROOM.back - backDepth / 2))

    const z0 = FIRST_ROW_Z - ROW_DEPTH / 2
    const z1 = rowZ(ROWS.length - 1) + ROW_DEPTH / 2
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

    for (let z = ROOM.front + 1.6; z < ROOM.back; z += 2) {
      for (const side of [-1, 1]) {
        struct.push(box(0.22, ROOM.height, 0.14, side * (W - 0.11), ROOM.height / 2, z + 1.6))
      }
    }
    for (const s of SCONCES) struct.push(box(0.08, 0.36, 0.16, s.side * (W - 0.04), s.y, s.z))
    struct.push(box(SCREEN.width + 0.6, SCREEN.height + 0.6, 0.1, 0, SCREEN.y, SCREEN.z - 0.06))

    return { structure: merge(struct), steps: merge(stepsList), leds: merge(ledList), brass: merge(trim), aisle: merge(runner) }
  }, [])

  const ledMat = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(() => {
    ledMat.current.color.copy(LED).multiplyScalar(0.2 + sceneLevel.lights * 0.68)
  })

  const W = ROOM.halfWidth
  const L = ROOM.back - ROOM.front
  const midZ = (ROOM.back + ROOM.front) / 2

  return (
    <group>
      <mesh position={[0, 0, (ROOM.front + FIRST_ROW_Z) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[W * 2, FIRST_ROW_Z - ROOM.front + ROW_DEPTH]} />
        <meshStandardMaterial color="#1b1517" roughness={0.95} />
      </mesh>
      <mesh geometry={steps}>
        <meshStandardMaterial color="#201a1c" roughness={0.92} />
      </mesh>

      <mesh position={[-W, ROOM.height / 2, midZ]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[L, ROOM.height]} />
        <meshStandardMaterial color="#411f27" roughness={0.85} />
      </mesh>
      <mesh position={[W, ROOM.height / 2, midZ]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[L, ROOM.height]} />
        <meshStandardMaterial color="#411f27" roughness={0.85} />
      </mesh>
      <mesh position={[0, ROOM.height, midZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[W * 2, L]} />
        <meshStandardMaterial color="#0d0b0b" roughness={1} />
      </mesh>
      <mesh position={[0, ROOM.height / 2, ROOM.front]}>
        <planeGeometry args={[W * 2, ROOM.height]} />
        <meshStandardMaterial color="#0a0909" roughness={1} />
      </mesh>
      <mesh position={[0, ROOM.height / 2, ROOM.back]} rotation-y={Math.PI}>
        <planeGeometry args={[W * 2, ROOM.height]} />
        <meshStandardMaterial color="#141112" roughness={1} />
      </mesh>
      <mesh position={[0, ROOM.height - 1.6, ROOM.back - 0.02]} rotation-y={Math.PI}>
        <planeGeometry args={[0.9, 0.5]} />
        <meshBasicMaterial color="#fff2dc" toneMapped={false} />
      </mesh>

      <Velvet />
      <mesh geometry={aisle}>
        <meshStandardMaterial color="#791129" roughness={1} />
      </mesh>
      <mesh geometry={brass}>
        <meshStandardMaterial color="#c58646" metalness={0.52} roughness={0.42} />
      </mesh>
      <mesh geometry={structure}>
        <meshStandardMaterial color="#1a1516" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh geometry={leds}>
        <meshBasicMaterial ref={ledMat} toneMapped={false} />
      </mesh>

      <SconceGlows />
    </group>
  )
}

function SconceGlows() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const map = useMemo(() => coneTexture(), [])
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.8, 3.4)
    g.translate(0, 1.7, 0)
    return g
  }, [])
  const count = SCONCES.length * 2

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    let i = 0
    for (const s of SCONCES) {
      for (const dir of [1, -1]) {
        o.position.set(s.side * (ROOM.halfWidth - 0.05), s.y + dir * 0.54, s.z)
        o.rotation.set(0, (-s.side * Math.PI) / 2, dir === 1 ? 0 : Math.PI)
        o.scale.set(1, dir === 1 ? 1 : 0.8, 1)
        o.updateMatrix()
        ref.current.setMatrixAt(i++, o.matrix)
      }
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [])

  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(() => {
    mat.current.opacity = 0.15 + sceneLevel.lights * 0.85
  })

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshBasicMaterial
        ref={mat}
        map={map}
        color={SCONCE}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
