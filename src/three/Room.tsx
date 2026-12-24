import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { floorAt, rowY, rowZ, useLayout, type Layout, type Vec3 } from './layout'
import { filmChunk, finish, finishChunk, lampChunk, light } from './light'
import { roomMood, type RoomMood } from './roomMood'
import { sheet } from './sheet'
import { grainTexture } from './textures'
import { Drapes } from './Drapes'

const BLADE = 2.3
const RELIEF = { near: 0.05, far: 0.2 }
const SLIT = { low: 1.05, high: 4.1 }
const FLUTES = 8

const wallVertex = `
  attribute float aShade;
  attribute vec3 aSlit;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec3 vSlit;
  varying float vShade;
  void main() {
    vPos = position;
    vFace = normal;
    vSlit = aSlit;
    vShade = aShade;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const wallFragment = `
  uniform vec3 uWall;
  uniform vec3 uFill;
  uniform vec3 uSlit;
  uniform sampler2D uGrain;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec3 vSlit;
  varying float vShade;
  ${filmChunk}
  ${finishChunk}

  vec2 flute() {
    float at = (vPos.z - vSlit.x) / ${(BLADE / FLUTES).toFixed(4)};
    float f = fract(at) - 0.5;
    float blur = fwidth(at);
    float body = smoothstep(0.5, 0.5 - max(0.14, blur * 1.6), abs(f));
    float clear = 1.0 - smoothstep(0.16, 0.42, blur);
    return vec2(f * 2.1 * body * clear, mix(0.84, 0.46 + 0.54 * body, clear));
  }

  float slitWash() {
    float t = max(vPos.z - vSlit.x, 0.0);
    float h = vPos.y - vSlit.y - ${SLIT.low.toFixed(2)};
    float l = ${(SLIT.high - SLIT.low).toFixed(2)};
    float r = t * t + 0.1;
    float span = 0.5 * (h / sqrt(h * h + r) + (l - h) / sqrt((l - h) * (l - h) + r));
    return max(span, 0.0) * 0.05 / r * vSlit.z;
  }

  void main() {
    vec3 n = normalize(vFace);
    float ceiling = step(0.7, abs(n.y));
    vec2 slat = mix(vec2(0.0, 1.0), flute(), step(0.7, abs(n.x)));
    n = normalize(n + vec3(0.0, 0.0, slat.x));
    vec2 weave = mix(vPos.zy, vPos.xz, ceiling);
    float grain = 0.8 + 0.4 * texture2D(uGrain, weave * 0.7).r;
    float above = max(vPos.y - vSlit.y, 0.0);
    float foot = 1.0 - 0.6 * exp(-above * 2.2) * (1.0 - ceiling);
    vec3 color = uWall * uFill * mix(1.0, 0.45, smoothstep(3.5, 9.5, above));
    color += uSlit * slitWash() * (1.0 - slat.x * 0.6);
    color += filmColor(vPos, n) * received(filmFlux(vPos), n) * uFilmLevel * 0.8;
    gl_FragColor = vec4(shoulder(color * grain * foot * vShade * slat.y), 1.0);
    ${finish}
  }
`

const floorVertex = `
  attribute vec4 aEdge;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec4 vEdge;
  void main() {
    vPos = position;
    vFace = normal;
    vEdge = aEdge;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const floorFragment = `
  uniform vec3 uFloor;
  uniform vec3 uFill;
  uniform vec3 uHouse;
  uniform vec3 uLampColor;
  uniform float uFirstRow;
  uniform sampler2D uGrain;
  varying vec3 vPos;
  varying vec3 vFace;
  varying vec4 vEdge;
  ${filmChunk}
  ${lampChunk}
  ${finishChunk}

  vec3 mirrored(vec3 n) {
    vec3 ray = reflect(normalize(vPos - cameraPosition), n);
    if (ray.z > -0.05) return vec3(0.0);
    vec2 hit = vPos.xy + ray.xy * ((uFrame.w - vPos.z) / ray.z) + vec2(0.0, 1.1);
    vec2 uv = (hit - vec2(0.0, uFrame.z)) / (uFrame.xy * 2.0) + 0.5;
    vec2 inside = smoothstep(vec2(-0.06), vec2(0.1), uv) * smoothstep(vec2(-0.06), vec2(0.1), 1.0 - uv);
    float graze = pow(1.0 - abs(ray.y), 3.0);
    return texture2D(uFilm, clamp(uv, 0.02, 0.98)).rgb * inside.x * inside.y * (0.05 + 0.35 * graze);
  }

  void main() {
    vec3 n = normalize(vFace);
    float level = step(0.5, n.y);
    float grain = 0.7 + 0.6 * texture2D(uGrain, (vPos.xz + vPos.yy) * 0.9).r;
    float riser = 1.0 - 0.55 * exp(-max(vEdge.x - vPos.z, 0.0) * 5.0) * vEdge.y;
    float hidden = mix(1.0, vEdge.z, smoothstep(uFirstRow - 1.2, uFirstRow + 0.4, vPos.z));
    float from = vPos.z - vEdge.w;
    float soft = fwidth(vPos.z);
    float trim = level * (1.0 - smoothstep(0.035 - soft, 0.035 + soft, from)) * vEdge.y;
    vec3 spill = mix(filmColor(vPos, n * 0.6), uFilmMean, 0.45) * uFilmLevel;
    float bounce = exp(-max(vPos.z - uFrame.w, 0.0) * 0.42) * 0.05 * level;
    vec3 color = uFloor * (uFill + uHouse * max(n.y, 0.15));
    color += spill * (received(filmFlux(vPos), n) * 0.21 + bounce) * hidden;
    color *= grain * riser;
    color += trim * (uFill * 0.05 + spill * 0.14);
    color += mirrored(n) * uFilmLevel * 0.5 * hidden * level;
    color += mix(uLampColor, vec3(1.0), 0.35) * lampLight(vPos, 1.3) * 0.62 * (0.35 + 0.65 * max(n.y, 0.0)) * grain * riser;
    gl_FragColor = vec4(shoulder(color), 1.0);
    ${finish}
  }
`

const glowVertex = `
  attribute vec3 aGlow;
  attribute vec2 aSpot;
  varying vec3 vGlow;
  varying vec2 vSpot;
  void main() {
    vGlow = aGlow;
    vSpot = aSpot;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const glowFragment = `
  uniform vec3 uSlit;
  uniform vec3 uGuide;
  varying vec3 vGlow;
  varying vec2 vSpot;
  void main() {
    gl_FragColor = vec4(uSlit * vGlow.x + uGuide * vGlow.y, 1.0);
    #include <colorspace_fragment>
    float fade = max(1.0 - length(vSpot), 0.0);
    gl_FragColor.rgb *= mix(1.0, fade * fade, vGlow.z);
  }
`

const SPOT = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

function buildWalls(layout: Layout, reach: number) {
  const { room, screen, firstRowZ, scale } = layout
  const top = room.height + 10 * scale
  const walls = sheet({ aShade: 1, aSlit: 3 })
  const ceiling = sheet({ aShade: 1, aSlit: 3 })
  const glow = sheet({ aGlow: 3, aSpot: 2 })
  const start = screen.z + 4
  const level = (z: number) => {
    const lit = 0.3 + 0.7 * THREE.MathUtils.smoothstep(z, firstRowZ - 1.5, firstRowZ + 5)
    return z < firstRowZ - 2 ? 0 : lit * (1 - 0.85 * THREE.MathUtils.smoothstep(z, room.back - 2, room.back + 3))
  }
  for (const side of [-1, 1]) {
    const x = (depth: number) => side * (room.halfWidth - depth)
    for (let z = start; z < reach; z += BLADE) {
      const end = z + BLADE
      const slit = [z, floorAt(layout, z), z > start ? level(z) : 0]
      walls.quad([[x(RELIEF.near), 0, z], [x(RELIEF.far), 0, end], [x(RELIEF.far), top, end], [x(RELIEF.near), top, z]], [-side, 0, 0], { aShade: [1], aSlit: slit })
      const base = floorAt(layout, end)
      walls.quad([[x(RELIEF.far), 0, end], [x(RELIEF.near), 0, end], [x(RELIEF.near), top, end], [x(RELIEF.far), top, end]], [0, 0, 1], { aShade: [0.8], aSlit: [end, base, level(end) * 0.12] })
      const [a, b, front] = [x(RELIEF.near + 0.02), x(RELIEF.near + 0.075), end + 0.012]
      glow.quad([[a, base + SLIT.low, front], [b, base + SLIT.low, front], [b, base + SLIT.high, front], [a, base + SLIT.high, front]], [0, 0, 1], { aGlow: [level(end), 0, 0], aSpot: [0, 0] })
    }
  }
  const W = room.halfWidth
  const plank = 1.9
  for (let z = room.front; z < room.back; z += plank) {
    const end = Math.min(z + plank, room.back)
    const [near, far] = [room.height, room.height - 0.2]
    const plain = { aSlit: [0, 0, 0] }
    ceiling.quad([[-W, near, z], [W, near, z], [W, far, end], [-W, far, end]], [0, -1, 0], { ...plain, aShade: [0.8] })
    ceiling.quad([[-W, far, end], [W, far, end], [W, near, end], [-W, near, end]], [0, 0, 1], { ...plain, aShade: [0.35] })
  }
  walls.quad([[-W, 0, room.back], [W, 0, room.back], [W, room.height, room.back], [-W, room.height, room.back]], [0, 0, -1], { aShade: [0.7], aSlit: [0, 0, 0] })
  return { walls: walls.build(), ceiling: ceiling.build(), glow }
}

function buildFloor(layout: Layout, reach: number, glow: ReturnType<typeof buildWalls>['glow']) {
  const { room, rowDepth: D, rowRise: R, firstRowZ, lines, aisles } = layout
  const W = room.halfWidth
  const floor = sheet({ aEdge: 4 })
  const slab = (x0: number, x1: number, y: number, z0: number, z1: number, hidden: number, riser = 1) =>
    floor.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], { aEdge: [z1, riser, hidden, z0] })
  const face = (a: Vec3, b: Vec3, height: number, toward: Vec3, hidden = 0.2) =>
    floor.quad([a, b, [b[0], b[1] + height, b[2]], [a[0], a[1] + height, a[2]]], toward, { aEdge: [a[2] + 9, 0, hidden, a[2]] })
  const patch = (x: number, y: number, z: number, wide: number, deep: number): [Vec3, Vec3, Vec3, Vec3] =>
    [[x - wide, y, z - deep], [x + wide, y, z - deep], [x + wide, y, z + deep], [x - wide, y, z + deep]]
  const guide = (x: number, y: number, edge: number) => {
    glow.quad(patch(x, y + 0.008, edge + 0.055, 0.06, 0.016), [0, 1, 0], { aGlow: [0, 1, 0], aSpot: [0, 0] })
    glow.quad(patch(x, y + 0.006, edge + 0.2, 0.3, 0.2), [0, 1, 0], { aGlow: [0, 0.05, 1], aSpot: SPOT })
  }
  slab(-W, W, 0, room.front, firstRowZ - D / 2, 1, 0)
  for (let line = 0; line < lines; line++) {
    const z = rowZ(layout, line)
    const last = line === lines - 1
    slab(-W, W, rowY(layout, line), z - D / 2, last ? reach : z + D / 2, 0.3)
    if (line) face([-W, rowY(layout, line - 1), z - D / 2], [W, rowY(layout, line - 1), z - D / 2], R, [0, 0, -1])
  }
  for (const { x, half, lines: open } of aisles) {
    for (let line = 1; line < lines; line++) {
      if (!open.has(line - 1) || !open.has(line)) continue
      const y = rowY(layout, line - 1)
      const z = rowZ(layout, line) - D / 2
      const [a, b] = [x - half + 0.06, x + half - 0.06]
      slab(a, b, y + R / 2, z - D / 2, z, 0.6)
      face([a, y, z - D / 2], [b, y, z - D / 2], R / 2, [0, 0, -1])
      face([a, y, z - D / 2], [a, y, z], R / 2, [-1, 0, 0])
      face([b, y, z - D / 2], [b, y, z], R / 2, [1, 0, 0])
      for (const [height, edge] of [[y + R / 2, z - D / 2], [y + R, z]]) {
        for (const side of [-1, 1]) guide(x + side * (half - 0.17), height, edge)
      }
    }
  }
  return floor.build()
}

export function Room({ mood = roomMood() }: { mood?: RoomMood }) {
  const layout = useLayout()
  const geometry = useMemo(() => {
    const reach = layout.room.back + 14 * layout.scale
    const { walls, ceiling, glow } = buildWalls(layout, reach)
    return { walls, ceiling, floor: buildFloor(layout, reach, glow), glow: glow.build() }
  }, [layout])
  useEffect(() => () => Object.values(geometry).forEach((part) => part.dispose()), [geometry])
  const ceiling = useRef<THREE.Mesh>(null!)
  useFrame(({ camera }) => { ceiling.current.visible = camera.position.y < layout.room.height })

  const grain = useMemo(() => grainTexture(), [])
  useEffect(() => () => grain.dispose(), [grain])

  const materials = useMemo(() => {
    const shared = { ...light, uGrain: { value: grain } }
    return {
      walls: new THREE.ShaderMaterial({ vertexShader: wallVertex, fragmentShader: wallFragment, uniforms: { ...shared, uWall: { value: new THREE.Color(mood.wall) } } }),
      floor: new THREE.ShaderMaterial({ vertexShader: floorVertex, fragmentShader: floorFragment, uniforms: { ...shared, uFloor: { value: new THREE.Color('#1f1b21') }, uFirstRow: { value: layout.firstRowZ - layout.rowDepth / 2 } } }),
      glow: new THREE.ShaderMaterial({ vertexShader: glowVertex, fragmentShader: glowFragment, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    }
  }, [grain, mood.wall, layout])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  return (
    <group>
      <mesh geometry={geometry.walls} material={materials.walls} frustumCulled={false} />
      <mesh ref={ceiling} geometry={geometry.ceiling} material={materials.walls} frustumCulled={false} />
      <mesh geometry={geometry.floor} material={materials.floor} frustumCulled={false} />
      <mesh geometry={geometry.glow} material={materials.glow} frustumCulled={false} />
      <Drapes color={mood.drape} grain={grain} />
    </group>
  )
}
