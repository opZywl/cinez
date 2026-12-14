import { rowY, rowZ, type Layout, type Vec3 } from './layout'

// Em salas panorâmicas a largura domina a escala. Enquadra a projeção e as
// extremidades das fileiras no espaço da câmera, sem um FOV mínimo fixo.
export function wideOverview(layout: Layout, pos: Vec3, aspect: number) {
  const { screen, room } = layout
  const bounds = [
    { half: screen.width / 2, y: screen.y + screen.height / 2, z: screen.z },
    { half: screen.width / 2, y: screen.y - screen.height / 2, z: screen.z },
  ]
  for (let line = 0; line < layout.lines; line++) {
    const y = rowY(layout, line)
    const z = rowZ(layout, line)
    const half = room.halfWidth - 0.8
    bounds.push({ half, y, z: z + 0.75 }, { half, y: y + 1.65, z: z - 0.5 })
    bounds.push({ half, y: y + 1.65, z: z + 0.75 })
  }
  const angles = bounds.map(({ y, z }) => Math.atan2(pos[1] - y, pos[2] - z))
  const pitch = (Math.min(...angles) + Math.max(...angles)) / 2
  const sin = Math.sin(pitch)
  const cos = Math.cos(pitch)
  let tangent = 0
  for (const { half, y, z } of bounds) {
    const dy = pos[1] - y
    const dz = pos[2] - z
    const depth = dy * sin + dz * cos
    const vertical = Math.abs(dy * cos - dz * sin)
    tangent = Math.max(tangent, vertical / (depth * 0.86), half / (depth * Math.max(0.1, aspect) * 0.92))
  }
  const centerZ = (layout.firstRowZ + room.back) / 2
  const target: Vec3 = [0, pos[1] - (pos[2] - centerZ) * Math.tan(pitch), centerZ]
  return { pos, target, fov: 2 * Math.atan(tangent) * 180 / Math.PI }
}
