import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { seededRandom } from '../lib/format'
import { packagingTexture } from './textures'

const SCALE = { P: 0.82, M: 1, G: 1.14 } as const
export type BucketSize = keyof typeof SCALE

export interface SnackDisplay {
  size: BucketSize
  cups: 0 | 1 | 2
}

const HEIGHT = 1.6
const RADIUS = 0.86
const MAX = 320

function kernelGeometry() {
  const g = new THREE.SphereGeometry(0.113, 12, 10)
  const p = g.attributes.position
  const colors = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)
  const v = new THREE.Vector3()
  const shade = new THREE.Color()
  const toasted = new THREE.Color('#cb7529')
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = v.fromBufferAttribute(p, i).normalize()
    // A deformação usa a direção para manter a superfície contínua nas emendas da esfera.
    const fold = Math.sin(4 * x + y) * Math.sin(5 * z - y) * Math.cos(3 * y + x)
    v.multiplyScalar(0.112 * (0.93 + 0.39 * fold + 0.09 * Math.sin(8 * x + 4 * y)))
    p.setXYZ(i, v.x, v.y, v.z)
    shade.set('#fffbe7').lerp(toasted, THREE.MathUtils.clamp(0.15 - fold * 1.6, 0, 1))
    colors.setXYZ(i, shade.r, shade.g, shade.b)
  }
  g.setAttribute('color', colors)
  g.computeVertexNormals()
  return g
}

function Packaging({ cup = false }: { cup?: boolean }) {
  const label = useMemo(() => packagingTexture(cup), [cup])
  useEffect(() => () => label.dispose(), [label])
  const shell = useMemo(() => {
    const points = cup
      ? [[0, 0], [0.25, 0], [0.26, 0.02], [0.34, 1.05], [0.35, 1.07]]
      : [[0, 0], [0.55, 0], [0.57, 0.03], [RADIUS, HEIGHT], [RADIUS + 0.015, HEIGHT + 0.02]]
    const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64, -Math.PI)
    const { position, uv } = g.attributes
    for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / (cup ? 1.07 : HEIGHT + 0.02))
    return g
  }, [cup])
  return (
    <mesh geometry={shell}>
      <meshStandardMaterial map={label} roughness={0.55} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Bucket({ count }: { count: number }) {
  const kernels = useRef<THREE.InstancedMesh>(null!)
  const kernelGeo = useMemo(() => kernelGeometry(), [])
  useLayoutEffect(() => {
    const rand = seededRandom('heap')
    const o = new THREE.Object3D()
    const color = new THREE.Color()
    for (let i = 0; i < MAX; i++) {
      const a = i * 2.39996 + rand() * 0.15
      const r = Math.sqrt(i < 100 ? i / 100 : rand()) * (RADIUS - 0.04)
      const dome = (1 - (r / RADIUS) ** 2) * (i >= 230 ? 0.64 : 0.47)
      const y = HEIGHT + (i < 100 ? 0 : dome * (0.35 + rand() * 0.65)) - rand() * 0.055
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
      o.rotation.set(rand() * 6, rand() * 6, rand() * 6)
      const s = 0.86 + rand() * 0.4
      o.scale.set(s, s * (0.8 + rand() * 0.4), s)
      o.updateMatrix()
      kernels.current.setMatrixAt(i, o.matrix)
      kernels.current.setColorAt(i, color.setHSL(0.105 + rand() * 0.025, 0.83, 0.64 + rand() * 0.34, THREE.SRGBColorSpace))
    }
    kernels.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <group>
      <Packaging />
      <mesh position-y={HEIGHT + 0.02} rotation-x={Math.PI / 2}>
        <torusGeometry args={[RADIUS, 0.029, 12, 64]} />
        <meshStandardMaterial color="#ffedce" />
      </mesh>
      <instancedMesh ref={kernels} args={[kernelGeo, undefined, MAX]} count={Math.min(MAX, 230 + count * 45)}>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </instancedMesh>
    </group>
  )
}

function Cup() {
  return (
    <group>
      <Packaging cup />
      <mesh position-y={1.09}>
        <cylinderGeometry args={[0.37, 0.36, 0.06, 48]} />
        <meshStandardMaterial color="#f7f4ee" roughness={0.3} />
      </mesh>
      <mesh position-y={1.145}>
        <cylinderGeometry args={[0.27, 0.32, 0.06, 48]} />
        <meshStandardMaterial color="#ede7e0" roughness={0.3} />
      </mesh>
      <group position={[0.05, 1.44, 0]} rotation-z={-0.18}>
        <mesh>
          <cylinderGeometry args={[0.025, 0.025, 0.7, 12]} />
          <meshStandardMaterial color="#a70c24" />
        </mesh>
        {[0, 1, 2, 3, 4].map((n) => (
          <mesh key={n} position-y={0.29 - 0.11 * n}>
            <cylinderGeometry args={[0.026, 0.026, 0.05, 12]} />
            <meshStandardMaterial color="#fff0cf" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

type Props = { display: SnackDisplay; count: number }
type Spin = { angle: number; pointer: number | null; lastX: number }

function Showcase({ display: { size, cups }, count, spin, calm }: Props & { spin: RefObject<Spin>; calm: boolean }) {
  const invalidate = useThree((state) => state.invalidate)
  const rig = useRef<THREE.Group>(null!)
  const bucket = useRef<THREE.Group>(null!)
  const left = useRef<THREE.Group>(null!)
  const right = useRef<THREE.Group>(null!)

  useLayoutEffect(() => {
    const scale = SCALE[size]
    const timeline = gsap.timeline({ defaults: { duration: calm ? 0 : 0.65, ease: 'power3.out' } })
    timeline.to(bucket.current.scale, { x: scale, y: scale, z: scale }, 0)
    timeline.to(bucket.current.position, { x: cups === 1 ? -0.34 : 0 }, 0)
    for (const [cup, show] of [[left, cups === 2], [right, cups > 0]] as const) {
      const s = show ? 1 : 0.001
      timeline.to(cup.current.scale, { x: s, y: s, z: s, ease: 'back.out(1.4)' }, 0)
    }
    timeline.to(right.current.position, { x: cups === 2 ? 1.06 : 0.73 }, 0)
    if (calm) {
      timeline.progress(1)
      invalidate()
    }
    return () => { timeline.kill() }
  }, [cups, size, calm, invalidate])

  useFrame(({ clock }, dt) => {
    const target = spin.current.angle + (calm || spin.current.pointer !== null ? 0 : Math.sin(clock.elapsedTime * 0.65) * 0.18)
    rig.current.rotation.y = calm ? target : THREE.MathUtils.damp(rig.current.rotation.y, target, 14, dt)
  })

  return (
    <group ref={rig} position-y={-1.07}>
      <group ref={bucket}><Bucket count={count} /></group>
      <group ref={left} position={[-1.06, 0, 0.44]} rotation-y={0.18} scale={0.001}><Cup /></group>
      <group ref={right} position={[1.06, 0, 0.44]} rotation-y={-0.18} scale={0.001}><Cup /></group>
    </group>
  )
}

export default function PopcornScene(props: Props) {
  const invalidate = useRef<(() => void) | undefined>(undefined)
  const spin = useRef<Spin>({ angle: 0, pointer: null, lastX: 0 })
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return (
    <div
      className="size-full cursor-grab touch-pan-y active:cursor-grabbing"
      role="img" aria-label="Pipoca em 3D. Arraste para girar."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        spin.current.pointer = e.pointerId
        spin.current.lastX = e.clientX
      }}
      onPointerMove={(e) => {
        if (spin.current.pointer !== e.pointerId) return
        spin.current.angle += (e.clientX - spin.current.lastX) * 0.012
        invalidate.current?.()
        spin.current.lastX = e.clientX
      }}
      onLostPointerCapture={() => { spin.current.pointer = null }}
    >
      <Canvas
        dpr={[1, 2]} camera={{ position: [0, 1.25, 5.58], fov: 34 }} gl={{ antialias: true, alpha: true }}
        frameloop={calm ? 'demand' : 'always'} onCreated={(state) => { invalidate.current = state.invalidate }}
      >
        <hemisphereLight intensity={1.6} color="#fff6ee" groundColor="#b68777" />
        <directionalLight position={[3, 5, 4]} intensity={2.3} color="#fff5e9" />
        <directionalLight position={[-4, 2, -3]} intensity={3.4} color="#ffbb62" />
        <Showcase {...props} spin={spin} calm={calm} />
        <ContactShadows position={[0, -1.08, 0]} opacity={0.8} scale={6} blur={2.5} far={2} resolution={256} />
      </Canvas>
    </div>
  )
}
