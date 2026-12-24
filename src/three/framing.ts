import * as THREE from 'three'
import { rowY, rowZ, type Layout, type SeatInfo, type Vec3 } from './layout'

export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

export interface Shot {
  pos: Vec3
  target: Vec3
  fov: number
}

export interface Edges {
  x: number
  top: number
  bottom: number
}

const SEAT_TOP = 1.12
const STEEPEST = 52
const HEADROOM = 0.045
const SILHOUETTES = 0.41
const EVEN: Edges = { x: 0.94, top: 0.94, bottom: 0.94 }

function visiblePoints(layout: Layout) {
  const { screen, seats } = layout
  const points: Vec3[] = [-1, 1].flatMap((side) => [
    [(side * screen.width) / 2, screen.y + screen.height / 2, screen.z],
    [(side * screen.width) / 2, screen.y - screen.height / 2, screen.z],
  ] as Vec3[])
  const reach = new Map<number, number>()
  for (const { line, position } of seats) reach.set(line, Math.max(reach.get(line) ?? 0, Math.abs(position[0]) + 0.5))
  for (const [line, x] of reach) {
    const y = rowY(layout, line)
    const z = rowZ(layout, line)
    for (const side of [-1, 1]) points.push([side * x, y, z + 0.6], [side * x, y + SEAT_TOP, z + 0.75], [side * x, y + SEAT_TOP, z - 0.4])
  }
  return points
}

function fit(points: Vec3[], pitch: number, fov: number, aspect: number, edges: Edges) {
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)]
  const tall = Math.tan(THREE.MathUtils.degToRad(fov) / 2)
  const wide = tall * aspect
  let [side, over, under] = [-Infinity, -Infinity, -Infinity]
  for (const [x, y, z] of points) {
    const up = y * cos - z * sin
    const ahead = -y * sin - z * cos
    side = Math.max(side, Math.abs(x) - wide * edges.x * ahead)
    over = Math.max(over, up - tall * edges.top * ahead)
    under = Math.max(under, -up - tall * edges.bottom * ahead)
  }
  const byHeight = -(over + under) / ((edges.top + edges.bottom) * tall)
  const byWidth = -side / (wide * edges.x)
  const ahead = Math.min(byHeight, byWidth)
  const up = (over + tall * edges.top * ahead - under - tall * edges.bottom * ahead) / 2
  return { byHeight, byWidth, pos: [0, up * cos - ahead * sin, -up * sin - ahead * cos] as Vec3 }
}

export const edgesOf = (insets: Insets, width: number, height: number): Edges => ({
  x: 1 - (2 * Math.max(insets.left, insets.right)) / Math.max(1, width),
  top: 1 - (2 * insets.top) / Math.max(1, height),
  bottom: 1 - (2 * insets.bottom) / Math.max(1, height),
})

export function wideOverview(layout: Layout, from: Vec3, aspect: number, edges = EVEN): Shot {
  const points = visiblePoints(layout)
  const fov = THREE.MathUtils.lerp(30, 38, THREE.MathUtils.smoothstep(aspect, 0.7, 1.9))
  let pitch = Math.round(THREE.MathUtils.radToDeg(Math.atan2(from[1], from[2])))
  const seen = () => fit(points, THREE.MathUtils.degToRad(pitch), fov, aspect, edges)
  let shot = seen()
  while (pitch < STEEPEST && shot.byWidth < shot.byHeight) {
    pitch++
    shot = seen()
  }
  const [, y, z] = shot.pos
  const centre = (layout.firstRowZ + layout.room.back) / 2
  return { pos: shot.pos, target: [0, y - (z - centre) * Math.tan(THREE.MathUtils.degToRad(pitch)), centre], fov }
}

export function seatShots(layout: Layout, seat: SeatInfo, aspect: number): { close: Shot; pov: Shot } {
  const { screen } = layout
  const [x, y, z] = seat.position
  const eye: Vec3 = [x, y + 1.14, z + 0.1]
  const away = eye[2] - screen.z
  const corners = [-1, 1].map((side) => (side * screen.width) / 2 - x)
  const [left, right] = corners.map((across) => Math.atan2(across, away))
  const span = (right - left) / 2
  const yaw = (right + left) / 2
  const nearest = Math.min(...corners.map((across) => Math.hypot(across, away))) * Math.cos(span)
  const top = Math.atan2(screen.y + screen.height / 2 - eye[1], nearest) + HEADROOM
  const portrait = THREE.MathUtils.smoothstep(1.3 - aspect, 0, 0.6)
  const across = THREE.MathUtils.lerp(THREE.MathUtils.clamp(span + 0.09, 0.4, 0.84), 0.55, portrait)
  const byWidth = Math.atan(Math.tan(across) / aspect)
  const byHeight = Math.min((top + SILHOUETTES) / 2, 0.43)
  const half = THREE.MathUtils.clamp(Math.max(byWidth, byHeight), 0.27, 0.7)
  const fov = THREE.MathUtils.radToDeg(half * 2)
  const pitch = Math.min(Math.atan2(screen.y - eye[1], away), top - half)
  const ahead = 10
  return {
    close: { pos: [x * 0.96, y + 2.3, z + 1.9], target: [x * 0.7, y + 1, z - 3.4], fov },
    pov: { pos: eye, target: [x + Math.sin(yaw) * ahead, eye[1] + Math.tan(pitch) * ahead, eye[2] - Math.cos(yaw) * ahead], fov },
  }
}
