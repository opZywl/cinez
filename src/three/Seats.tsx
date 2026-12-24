import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SEAT_KINDS } from '../data/seats'
import { buildChair, type ChairShape } from './chair'
import { useLayout, type SeatInfo } from './layout'
import { filmChunk, finish, finishChunk, lampChunk, light, MAX_LAMPS } from './light'
import { seatFit, seatForm, type RoomMood } from './roomMood'
import { useScene } from './sceneStore'
import { grainTexture } from './textures'

const OCCUPIED = new THREE.Color('#2f2b32')
const BLOCKED = new THREE.Color('#131115')
const MINE = new THREE.Color('#ffeb9c')

const vertex = `
  attribute vec3 aPart;
  attribute vec2 aState;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec3 vTint;
  varying vec3 vFlux;
  varying vec3 vFilm;
  varying vec3 vPart;
  varying vec2 vState;
  varying vec2 vCloth;
  varying float vLamp;
  varying float vHouse;
  ${filmChunk}
  ${lampChunk}

  void main() {
    vec4 world = instanceMatrix * vec4(position, 1.0);
    vPos = world.xyz;
    vFace = mat3(instanceMatrix) * normal;
    vTint = instanceColor;
    vPart = aPart;
    vState = aState;
    vCloth = uv;
    vFlux = filmFlux(vPos);
    vFilm = filmColor(vPos, vec3(0.0)) * uFilmLevel;
    vLamp = lampLight(vPos, 0.95);
    vHouse = 1.0 - 0.28 * smoothstep(0.35, 1.15, abs(vPos.x) / uFrame.x);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragment = `
  uniform vec3 uFill;
  uniform vec3 uHouse;
  uniform vec3 uLampColor;
  uniform sampler2D uGrain;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec3 vTint;
  varying vec3 vFlux;
  varying vec3 vFilm;
  varying vec3 vPart;
  varying vec2 vState;
  varying vec2 vCloth;
  varying float vLamp;
  varying float vHouse;
  float received(vec3 flux, vec3 n) {
    float l = length(flux);
    return max((l * l + dot(flux, n)) / (l + 1.0), 0.0);
  }
  ${finishChunk}

  void main() {
    vec3 n = normalize(vFace);
    vec3 view = normalize(cameraPosition - vPos);
    float cloth = step(vPart.x, 0.5);
    float icon = step(1.5, vPart.x);
    float weave = 0.62 + 0.42 * texture2D(uGrain, vCloth * 1.7).r + 0.34 * texture2D(uGrain, vCloth * 0.4 + 0.3).r;
    vec3 base = mix(vec3(0.011, 0.01, 0.012), vTint, cloth);
    base = mix(base, mix(vec3(0.9), vec3(0.01), vState.x), icon);
    float up = max(n.y, 0.0);
    float key = 0.3 + 0.75 * up * (0.4 + 0.6 * up);
    float graze = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float glance = graze * graze * graze;
    float reach = length(vFlux);
    float toward = smoothstep(-0.25, 0.8, dot(n, vFlux) / max(reach, 1e-4));

    vec3 lit = uHouse * key * vHouse + uFill * 0.05;
    lit += vFilm * received(vFlux, n) * 2.0;
    lit += uLampColor * vLamp * (0.25 + 0.75 * up) * 0.9;
    lit = mix(lit, vec3(0.94 + 0.4 * up), vState.x);
    vec3 color = base * lit * mix(1.0, weave, cloth);
    color = mix(color, vec3(1.0, 0.95, 0.72), vState.x * cloth * up * 0.4);
    float nap = (1.0 - 0.7 * vState.y) * (1.0 - vState.x) * cloth;
    color += vFilm * pow(smoothstep(0.5, 1.0, graze), 1.6) * toward * reach * 5.0 * (1.0 - 0.8 * uHouse.g) * nap;
    color += mix(vTint, vec3(1.0), 0.2) * uHouse * vHouse * glance * 0.07 * nap;
    float blur = fwidth(vPart.z);
    float seam = (1.0 - smoothstep(0.0, 0.7 + blur, vPart.z)) / (1.0 + blur * 1.6);
    gl_FragColor = vec4(shoulder(color * vPart.y * (1.0 - 0.72 * seam)), 1.0);
    ${finish}
  }
`

const shadowVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`

const shadowFragment = `
  varying vec2 vUv;
  void main() {
    vec2 d = max(abs(vUv) - vec2(0.5, 0.52), 0.0) / vec2(0.5, 0.48);
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.82 * pow(1.0 - min(length(d), 1.0), 1.6));
  }
`

const beaconVertex = `
  uniform vec4 uLamps[${MAX_LAMPS}];
  varying vec3 vAt;
  varying float vPower;
  void main() {
    vec4 lamp = uLamps[gl_InstanceID];
    vAt = position;
    vPower = lamp.w;
    vec4 view = viewMatrix * vec4(lamp.xyz, 1.0);
    vec4 torch = viewMatrix * vec4(lamp.xyz + vec3(0.5, 5.2, 0.4), 1.0);
    float along = position.y * 0.5 + 0.5;
    vec2 side = normalize(vec2(view.y - torch.y, torch.x - view.x));
    vec4 halo = view + vec4(position.xy * 1.9, 0.0, 0.0);
    vec4 beam = mix(view, torch, along) + vec4(side * position.x * mix(0.62, 0.07, along), 0.0, 0.0);
    gl_Position = vPower > 0.0 ? projectionMatrix * mix(halo, beam, position.z) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`

const beaconFragment = `
  varying vec3 vAt;
  varying float vPower;
  void main() {
    float halo = pow(max(1.0 - length(vAt.xy), 0.0), 2.2) * 0.5;
    float across = 1.0 - abs(vAt.x);
    float beam = across * across * smoothstep(1.0, -0.7, vAt.y) * 0.2;
    gl_FragColor = vec4(vec3(1.0, 0.89, 0.55) * mix(halo, beam, vAt.z) * vPower, 1.0);
  }
`

function Beacons() {
  const geometry = useMemo(() => {
    const planes = [0, 1].map((kind) => new THREE.PlaneGeometry(2, 2).translate(0, 0, kind))
    const merged = mergeGeometries(planes)!
    planes.forEach((plane) => plane.dispose())
    return merged
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <instancedMesh args={[geometry, undefined, MAX_LAMPS]} frustumCulled={false} renderOrder={2}>
      <shaderMaterial vertexShader={beaconVertex} fragmentShader={beaconFragment} uniforms={{ uLamps: light.uLamps }} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  )
}

interface Props {
  occupied: Set<string>
  blocked: Set<string>
  selected: string[]
  interactive: boolean
  mood: RoomMood
  onSeatClick?: (id: string) => void
}

const lighter = ({ r, g, b }: THREE.Color) => new THREE.Color(r * 1.25 + 0.05, g * 1.25 + 0.05, b * 1.25 + 0.05)

function shapeOf(seat: SeatInfo, mood: RoomMood): ChairShape {
  const form = seatForm(seat.kind, mood)
  if (form === 'cadeira') return 'bay'
  if (form === 'dbox') return 'motion'
  if (form === 'larga') return 'wide'
  if (form === 'poltrona') return 'single'
  if (seat.pair) return seat.pair === 'start' ? 'left' : 'right'
  return seat.kind === 'duplo' ? 'sofa' : 'lounge'
}

export function Seats({ occupied, blocked, selected, interactive, mood, onSeatClick }: Props) {
  const { seats } = useLayout()
  const coarse = seats.length > 250
  const grain = useMemo(() => grainTexture(), [])
  useEffect(() => () => grain.dispose(), [grain])
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...light, uGrain: { value: grain } } }), [grain])
  useEffect(() => () => material.dispose(), [material])

  const { groups, places } = useMemo(() => {
    const byShape = new Map<ChairShape, number[]>()
    const list = seats.map((seat, i) => {
      const shape = shapeOf(seat, mood)
      const members = byShape.get(shape) ?? []
      members.push(i)
      byShape.set(shape, members)
      const free = new THREE.Color(seatFit(seat.kind, mood).color ?? SEAT_KINDS[seat.kind].color)
      return { shape, at: members.length - 1, free, hover: lighter(free), color: free.clone(), glow: 0, dull: 0, lift: 0 }
    })
    const sets = [...byShape].map(([shape, members]) => {
      const geometry = buildChair(shape, coarse)
      const state = new THREE.InstancedBufferAttribute(new Float32Array(members.length * 2), 2)
      geometry.setAttribute('aState', state)
      return { shape, geometry, state, count: members.length }
    })
    return { groups: sets, places: list }
  }, [seats, mood, coarse])
  useEffect(() => () => groups.forEach(({ geometry }) => geometry.dispose()), [groups])

  const meshes = useRef(new Map<ChairShape, THREE.InstancedMesh>())
  const hits = useRef<THREE.InstancedMesh>(null!)
  const shadows = useRef<THREE.InstancedMesh>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const chosen = useMemo(() => new Set(selected), [selected])
  const hovered = useRef<string | null>(null)
  useEffect(() => useScene.subscribe((s) => { hovered.current = s.hovered }), [])

  useLayoutEffect(() => {
    dummy.scale.setScalar(1)
    seats.forEach((seat, i) => {
      const { shape, at, color, lift } = places[i]
      const [x, y, z] = seat.position
      const mesh = meshes.current.get(shape)!
      dummy.position.set(x, y + lift, z)
      dummy.updateMatrix()
      mesh.setMatrixAt(at, dummy.matrix)
      mesh.setColorAt(at, color)
      const tall = shape === 'bay' ? 0.8 : 1.04
      dummy.position.set(x, y + tall / 2, z + 0.05)
      dummy.scale.set(1, tall, 1)
      dummy.updateMatrix()
      hits.current.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, y + 0.006, z + 0.02)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      shadows.current.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of [...meshes.current.values(), hits.current, shadows.current]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    hits.current.computeBoundingSphere()
  }, [seats, places, dummy])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 9)
    const dirty = new Set<THREE.InstancedMesh>()
    const { mode } = useScene.getState()
    const lit = mode === 'overview' || mode === 'intro' ? 1 : 0
    let lamps = 0
    seats.forEach((seat, i) => {
      const place = places[i]
      const mine = chosen.has(seat.id)
      const taken = !mine && occupied.has(seat.id)
      const shut = !mine && !taken && blocked.has(seat.id)
      const hover = interactive && hovered.current === seat.id && !taken && !shut
      const target = mine ? MINE : taken ? OCCUPIED : shut ? BLOCKED : hover ? place.hover : place.free
      const mesh = meshes.current.get(place.shape)!
      const { color } = place
      if (Math.abs(color.r - target.r) + Math.abs(color.g - target.g) + Math.abs(color.b - target.b) > 0.002) {
        mesh.setColorAt(place.at, color.lerp(target, k))
        dirty.add(mesh)
      }
      const dull = taken || shut ? 1 : 0
      if (Math.abs(place.glow - Number(mine)) + Math.abs(place.dull - dull) > 0.002) {
        place.glow += (Number(mine) - place.glow) * k
        place.dull += (dull - place.dull) * k
        const state = mesh.geometry.attributes.aState as THREE.InstancedBufferAttribute
        state.setXY(place.at, place.glow, place.dull)
        state.needsUpdate = true
      }
      const lift = mine ? 0.04 : hover ? 0.03 : 0
      if (Math.abs(place.lift - lift) > 0.0005) {
        place.lift += (lift - place.lift) * k
        dummy.position.set(seat.position[0], seat.position[1] + place.lift, seat.position[2])
        dummy.updateMatrix()
        mesh.setMatrixAt(place.at, dummy.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
      if (place.glow > 0.01 && lamps < MAX_LAMPS) {
        light.uLamps.value[lamps++].set(seat.position[0], seat.position[1] + 0.55, seat.position[2], place.glow * lit)
      }
    })
    for (let i = lamps; i < MAX_LAMPS; i++) light.uLamps.value[i].w = 0
    dirty.forEach((mesh) => { mesh.instanceColor!.needsUpdate = true })
  })

  const seatAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? null : seats[e.instanceId] ?? null)
  const active = () => interactive && useScene.getState().mode === 'overview'

  return (
    <group>
      {groups.map(({ shape, geometry, count }) => (
        <instancedMesh
          key={`${shape}${count}`}
          ref={(mesh) => {
            if (!mesh) return
            meshes.current.set(shape, mesh)
            return () => { meshes.current.delete(shape) }
          }}
          args={[geometry, material, count]}
          frustumCulled={false}
        />
      ))}
      <instancedMesh ref={shadows} args={[undefined, undefined, seats.length]} frustumCulled={false} renderOrder={1}>
        <planeGeometry args={[1.5, 1.36]} onUpdate={(geometry) => { if (geometry.attributes.normal.getZ(0) > 0.5) geometry.rotateX(-Math.PI / 2) }} />
        <shaderMaterial vertexShader={shadowVertex} fragmentShader={shadowFragment} transparent depthWrite={false} />
      </instancedMesh>
      <Beacons />
      <instancedMesh
        ref={hits}
        args={[undefined, undefined, seats.length]}
        visible={false}
        onPointerMove={(e) => {
          if (!active()) return
          e.stopPropagation()
          const seat = seatAt(e)
          const { hovered: current, setHovered, preview } = useScene.getState()
          if (seat && current !== seat.id) setHovered(seat.id)
          document.body.style.cursor = seat && (preview || (!occupied.has(seat.id) && !blocked.has(seat.id))) ? 'pointer' : 'not-allowed'
        }}
        onPointerOut={() => {
          useScene.getState().setHovered(null)
          document.body.style.cursor = ''
        }}
        onClick={(e) => {
          if (!active()) return
          e.stopPropagation()
          if (e.delta > 6) return
          const seat = seatAt(e)
          document.body.style.cursor = ''
          if (seat) onSeatClick?.(seat.id)
        }}
      >
        <boxGeometry args={[0.92, 1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  )
}
