import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useLayout, type Layout } from './layout'

type Point = [number, number, number]

function pleats(folds: number, profile: (u: number, v: number, wave: number) => Point) {
  const geometry = new THREE.PlaneGeometry(1, 1, folds * 14, 24)
  const { uv, position } = geometry.attributes
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i)
    const v = uv.getY(i)
    const phase = u * folds * Math.PI * 2 + Math.sin(v * 4 + u * 18) * 0.24
    const wave = Math.sin(phase) + 0.14 * Math.cos(2 * phase)
    position.setXYZ(i, ...profile(u, v, wave))
    // Escurece o interior de cada dobra e a barra junto ao chão.
    const light = (0.56 + wave * 0.42) * (0.4 + Math.min(0.6, v * 3))
    colors.set([light, light, light], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function buildDrapes({ room, screen }: Layout) {
  const W = room.halfWidth
  const folds = (n: number) => Math.max(n, Math.round((n * W) / 8))
  const hem = screen.y + screen.height / 2 + 0.98
  const sill = screen.y - screen.height / 2 - 0.46
  const panels = []
  for (const side of [-1, 1]) {
    panels.push(pleats(6, (u, v, wave) => {
      const gather = Math.abs(v - 0.36) ** 1.4
      const width = 0.82 + gather * 1.14
      return [side * (W - u * width), v * room.height, screen.z + 0.36 + wave * 0.105 + gather * 0.28]
    }))
    panels.push(pleats(7, (u, v, wave) => [
      side * (W - 0.1 - wave * 0.08), v * room.height, u * 3.9 - 0.3,
    ]))
  }
  panels.push(pleats(folds(54), (u, v, wave) => {
    const edge = hem - 0.45 * Math.sin(Math.PI * 3 * u) ** 2
    return [(u - 0.5) * W * 2, edge + v * (room.height - edge), screen.z + 0.25 + wave * 0.09]
  }))
  panels.push(pleats(folds(62), (u, v, wave) => [
    (u - 0.5) * W * 2, v * sill, screen.z + 0.22 + wave * 0.06,
  ]))
  const merged = mergeGeometries(panels)!
  panels.forEach((p) => p.dispose())
  return merged
}

export function Velvet({ color = '#8e1428' }: { color?: string }) {
  const layout = useLayout()
  const fabric = useMemo(() => buildDrapes(layout), [layout])
  return (
    <mesh geometry={fabric}>
      <meshStandardMaterial
        color={color}
        roughness={0.85}
        emissive="#200207"
        side={THREE.DoubleSide}
        vertexColors
      />
    </mesh>
  )
}
