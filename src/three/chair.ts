import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type ChairShape = 'single' | 'left' | 'right' | 'lounge' | 'sofa' | 'wide' | 'motion' | 'bay'

type Point = [number, number, number]

interface Shell {
  left: number
  right: number
  shared: boolean
  front: number
  back: number
  arm: number
  spine: number
  outer: number
  inner: number
  armTop: number
  backTop: number
  lean: number
}

interface Pad {
  x0: number
  x1: number
  z0: number
  z1: number
  low: number
  top: number
}

interface Detail {
  corner: number
  round: number
  pad: number
  nose: number
  slope: number
}

export const SEAT_PITCH = 0.95

const PART = { fabric: 0, hard: 1, icon: 2 }
const LOW = 0.12
const GROOVE = 4
const FINE: Detail = { corner: 9, round: 8, pad: 4, nose: 5, slope: 5 }
const COARSE: Detail = { corner: 6, round: 5, pad: 3, nose: 4, slope: 3 }

const SINGLE: Shell = {
  left: -0.43, right: 0.43, shared: false, front: -0.45, back: 0.45,
  arm: 0.15, spine: 0.2, outer: 0.26, inner: 0.13, armTop: 0.6, backTop: 1, lean: 0.2,
}

const { clamp, lerp, smoothstep } = THREE.MathUtils

const rise = (shell: Shell, z: number) => smoothstep(z, -0.24, shell.back - 0.14)
const leanAt = (shell: Shell, y: number, z: number) => shell.lean * Math.max(0, y - 0.4) * rise(shell, z)

function topAt(shell: Shell, x: number, z: number) {
  const crown = shell.shared ? 1 : Math.cos((clamp(x / (shell.right - shell.left), -0.5, 0.5)) * Math.PI)
  return lerp(shell.armTop, shell.backTop + 0.035 * crown, rise(shell, z))
}

function mark(geometry: THREE.BufferGeometry, part: number, shade = 1, seam: (vertex: number) => number = () => 1) {
  const { count } = geometry.attributes.position
  const data = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) data.set([part, shade, seam(i)], i * 3)
  geometry.setAttribute('aPart', new THREE.BufferAttribute(data, 3))
  return geometry
}

function loft(rings: Point[][], closed = false) {
  const across = rings[0].length
  const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  let along = 0
  rings.forEach((ring, i) => {
    if (i) along += Math.max(...ring.map((p, k) => gap(p, rings[i - 1][k])))
    let up = 0
    ring.forEach((p, k) => {
      if (k) up += gap(p, ring[k - 1])
      position.push(...p)
      uv.push(along, up)
      if (i === rings.length - 1 || (k === across - 1 && !closed)) return
      const a = i * across + k
      const b = i * across + ((k + 1) % across)
      index.push(a, a + across, b, b, a + across, b + across)
    })
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

interface Slice {
  outside: [number, number]
  inside: [number, number]
  cap: number
}

function shellSlices(shell: Shell, detail: Detail) {
  const { left, right, front, back, arm, spine, outer, inner } = shell
  const armSlices = (x: number, side: number): Slice[] => {
    const slice = (z: number, cap = 0): Slice => {
      const half = (Math.cos(cap) * arm) / 2
      const middle = x + (side * arm) / 2
      return { outside: [middle - side * half, z], inside: [middle + side * half, z], cap }
    }
    const nose = Array.from({ length: detail.nose }, (_, i) => (Math.PI / 2) * (1 - i / (detail.nose - 1)))
    const [low, high] = [-0.26, back - Math.max(outer, spine + inner) - 0.02]
    const slope = Array.from({ length: detail.slope }, (_, i) => low + ((high - low) * i) / (detail.slope - 1))
    return [...nose.map((cap) => slice(front + arm * 0.6 * (1 - Math.sin(cap)), cap)), ...slope.map((z) => slice(z))]
  }
  const cornerSlices = (x: number, side: number): Slice[] =>
    Array.from({ length: detail.corner + 1 }, (_, i) => {
      const angle = (i / detail.corner) * (Math.PI / 2)
      const [across, along] = [1 - Math.cos(angle), Math.sin(angle)]
      return {
        outside: [x + side * outer * across, back - outer + outer * along],
        inside: [x + side * (arm + inner * across), back - spine - inner + inner * along],
        cap: 0,
      }
    })
  const flat = (x: number): Slice => ({ outside: [x, back], inside: [x, back - spine], cap: 0 })
  const start = [...armSlices(left, 1), ...cornerSlices(left, 1)]
  if (shell.shared) return [...start, flat((left + right) / 2), flat(right)]
  return [...start, flat((left + right) / 2), ...cornerSlices(right, -1).reverse(), ...armSlices(right, -1).reverse()]
}

function shellGeometry(shell: Shell, detail: Detail) {
  const rings = shellSlices(shell, detail).map(({ outside, inside, cap }) => {
    const x = (outside[0] + inside[0]) / 2
    const z = (outside[1] + inside[1]) / 2
    const top = topAt(shell, x, z) - 0.05 * (1 - Math.cos(cap))
    const curve = clamp(Math.hypot(outside[0] - inside[0], outside[1] - inside[1]) * 0.34, 0.03, 0.058)
    const at = (across: number, y: number): Point => [
      lerp(inside[0], outside[0], across), y, lerp(inside[1], outside[1], across) + leanAt(shell, y, z),
    ]
    const seam = top - curve - 0.05
    return [
      at(0.9, LOW), at(1, LOW + 0.04), at(1.05, (LOW + seam) / 2), at(1, seam - 0.014), at(0.965, seam), at(1, seam + 0.014),
      ...Array.from({ length: detail.round + 1 }, (_, i) => {
        const angle = (i / detail.round) * Math.PI
        return at(0.5 + Math.sign(Math.cos(angle)) * Math.pow(Math.abs(Math.cos(angle)), 0.62) / 2, top - curve + curve * Math.sin(angle))
      }),
      at(0, LOW + 0.02),
    ]
  })
  return mark(loft(rings), PART.fabric, 1, (vertex) => Number(vertex % rings[0].length !== GROOVE))
}

function outline({ x0, x1, z0, z1 }: Pad, inset: number, front: number, rear: number, steps: number) {
  const corners: [number, number, number, number][] = [[x0, z0, front, 2], [x1, z0, front, 3], [x1, z1, rear, 0], [x0, z1, rear, 1]]
  return corners.flatMap(([x, z, radius, turn]) => {
    const r = clamp(radius - inset, 0.004, (x1 - x0) / 2 - inset - 0.002)
    const cx = x === x0 ? x0 + inset + r : x1 - inset - r
    const cz = z === z0 ? z0 + inset + r : z1 - inset - r
    return Array.from({ length: steps + 1 }, (_, i) => {
      const angle = (turn + i / steps) * (Math.PI / 2)
      return [cx + r * Math.cos(angle), cz + r * Math.sin(angle)] as const
    })
  })
}

function padGeometry(pad: Pad, steps: number, { front = 0.16, rear = 0.05, edge = 0.055, crown = 0.02, part = PART.fabric } = {}) {
  const tilt = crown ? 0.05 : 0
  const ring = (inset: number, y: number, slope = tilt) =>
    outline(pad, inset, front, rear, steps).map(([x, z]): Point => [x, y + (pad.z1 - z) * slope, z])
  const turns = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * (Math.PI / 2))
  const middle: Point = [(pad.x0 + pad.x1) / 2, pad.top + crown + ((pad.z1 - pad.z0) / 2) * tilt, (pad.z0 + pad.z1) / 2]
  const rings = [
    ring(0.015, pad.low, 0),
    ...turns.map((angle) => ring(edge * (1 - Math.cos(angle)), pad.top - edge + edge * Math.sin(angle))),
    ring(Math.min(edge + 0.08, (pad.x1 - pad.x0) / 2 - 0.02), pad.top + crown * 0.75),
  ]
  const geometry = loft([...rings, rings[0].map(() => middle)], true)
  const { normal, position } = geometry.attributes
  for (let i = rings[0].length * (rings.length - 1); i < normal.count; i++) {
    const puff = new THREE.Vector3((position.getX(i) - middle[0]) * crown * 9, 1, tilt + (position.getZ(i) - middle[2]) * crown * 9).normalize()
    normal.setXYZ(i, puff.x, puff.y, puff.z)
  }
  return mark(geometry, part)
}

function block(width: number, height: number, depth: number, at: Point, shade: number) {
  const geometry = new THREE.BoxGeometry(width, height, depth)
  geometry.translate(...at)
  return mark(geometry, PART.hard, shade)
}

const solid = (...sides: number[]) => Math.hypot(...sides.map((side) => Math.max(side, 0))) + Math.min(Math.max(...sides), 0)

function roundRect(x: number, z: number, box: { x0: number; x1: number; z0: number; z1: number }, r: number) {
  return solid(Math.abs(x - (box.x0 + box.x1) / 2) - (box.x1 - box.x0) / 2 + r, Math.abs(z - (box.z0 + box.z1) / 2) - (box.z1 - box.z0) / 2 + r) - r
}

function occlude(geometry: THREE.BufferGeometry, shell: Shell, pads: Pad[]) {
  const reach = shell.shared ? 2 : shell.right
  const outer = { x0: shell.left, x1: reach, z0: shell.front, z1: shell.back }
  const inner = { x0: shell.left + shell.arm, x1: shell.shared ? 4 : reach - shell.arm, z0: -3, z1: shell.back - shell.spine }
  const distance = (x: number, y: number, z: number) => {
    const upright = z - leanAt(shell, y, z)
    const wall = Math.max(roundRect(x, upright, outer, shell.outer), -roundRect(x, upright, inner, shell.inner))
    return Math.min(
      y,
      solid(wall, y - topAt(shell, x, z)),
      solid(SEAT_PITCH - 0.43 - Math.abs(x), y - 0.75),
      solid(0.58 - z, y - 0.42),
      ...pads.map((pad) => solid(roundRect(x, z, pad, 0.05), y - pad.top)),
    )
  }
  const { position, normal, aPart } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    let open = 1
    for (const [step, weight] of [[0.05, 0.3], [0.12, 0.3], [0.26, 0.24], [0.5, 0.16]]) {
      const hit = distance(
        position.getX(i) + normal.getX(i) * step,
        position.getY(i) + normal.getY(i) * step,
        position.getZ(i) + normal.getZ(i) * step,
      )
      open -= weight * clamp(1 - hit / step, 0, 1)
    }
    aPart.setY(i, aPart.getY(i) * clamp(open, 0.04, 1))
  }
}

function join(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts)!
  parts.forEach((part) => part.dispose())
  return merged
}

function chair(shell: Shell, pads: Pad[], detail: Detail) {
  const parts = [
    shellGeometry(shell, detail),
    ...pads.map((pad) => padGeometry(pad, detail.pad)),
    block(shell.right - shell.left - 0.1, 0.2, 0.6, [(shell.left + shell.right) / 2, 0.14, 0.03], 0.5),
  ]
  const geometry = join(parts)
  occlude(geometry, shell, pads)
  return geometry
}

function cushion(shell: Shell, gap = 0.045, tongue = 0.035): Pad {
  return {
    x0: shell.left + shell.arm + gap,
    x1: shell.shared ? shell.right - gap / 2 : shell.right - shell.arm - gap,
    z0: shell.front - tongue,
    z1: shell.back - shell.spine - gap,
    low: 0.2,
    top: 0.46,
  }
}

function mirrored(geometry: THREE.BufferGeometry) {
  geometry.scale(-1, 1, 1)
  const index = geometry.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    index.setX(i, index.getX(i + 2))
    index.setX(i + 2, a)
  }
  return geometry
}

function bay() {
  const plate = { x0: -0.4, x1: 0.4, z0: -0.52, z1: 0.42, low: 0, top: 0.03 }
  const board = padGeometry({ x0: -0.36, x1: 0.36, z0: -0.34, z1: 0.34, low: 0, top: 0.05 }, 4, { front: 0.11, rear: 0.11, edge: 0.015, crown: 0 })
  const ink: THREE.BufferGeometry[] = []
  const flat = (geometry: THREE.BufferGeometry, x: number, y: number) => {
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(x, 0.053, -0.02 - y)
    ink.push(mark(geometry, PART.icon))
  }
  const line = (from: [number, number], to: [number, number], width = 0.046) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const stroke = new THREE.PlaneGeometry(length, width)
    stroke.rotateZ(Math.atan2(to[1] - from[1], to[0] - from[0]))
    flat(stroke, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2)
    flat(new THREE.CircleGeometry(width / 2, 10), ...from)
    flat(new THREE.CircleGeometry(width / 2, 10), ...to)
  }
  flat(new THREE.CircleGeometry(0.046, 18), -0.04, 0.215)
  line([-0.04, 0.115], [-0.027, -0.035])
  line([-0.027, -0.035], [0.105, -0.035])
  line([0.105, -0.035], [0.158, -0.185])
  line([-0.036, 0.055], [0.08, 0.055], 0.037)
  flat(new THREE.RingGeometry(0.132, 0.175, 34, 1, Math.PI * 0.72, Math.PI * 1.16), -0.018, -0.105)
  const sign = join([board, ...ink])
  sign.rotateX(0.72)
  sign.translate(0, 0.52, -0.08)
  return join([
    padGeometry(plate, 4, { front: 0.12, rear: 0.12, edge: 0.012, crown: 0, part: PART.hard }),
    block(0.07, 0.42, 0.05, [0, 0.24, -0.12], 0.9),
    sign,
  ])
}

export function buildChair(shape: ChairShape, coarse: boolean): THREE.BufferGeometry {
  const detail = coarse ? COARSE : FINE
  if (shape === 'bay') return bay()
  if (shape === 'left' || shape === 'right') {
    const half = { ...SINGLE, right: SEAT_PITCH / 2, shared: true }
    const geometry = chair(half, [cushion(half)], detail)
    return shape === 'left' ? geometry : mirrored(geometry)
  }
  if (shape === 'sofa') {
    const shell = { ...SINGLE, left: -0.455, right: 0.455, arm: 0.105 }
    const { x0, x1, ...rest } = cushion(shell)
    return chair(shell, [{ ...rest, x0, x1: -0.014 }, { ...rest, x0: 0.014, x1 }], detail)
  }
  if (shape === 'wide') {
    const shell = { ...SINGLE, left: -0.46, right: 0.46, arm: 0.095 }
    return chair(shell, [cushion(shell)], detail)
  }
  if (shape === 'lounge') {
    const shell = { ...SINGLE, left: -0.45, right: 0.45, arm: 0.15, spine: 0.24, front: -0.42, backTop: 1.06 }
    return chair(shell, [cushion(shell, 0.045, 0.2)], detail)
  }
  if (shape === 'motion') {
    const shell = { ...SINGLE, arm: 0.165, spine: 0.22, armTop: 0.62, backTop: 1.08 }
    const geometry = chair(shell, [cushion(shell)], detail)
    geometry.translate(0, 0.14, 0)
    return join([
      geometry,
      block(0.92, 0.075, 1.02, [0, 0.038, 0], 0.55),
      block(0.4, 0.1, 0.5, [0, 0.11, 0], 0.15),
    ])
  }
  return chair(SINGLE, [cushion(SINGLE)], detail)
}
