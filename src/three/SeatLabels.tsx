import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useLayout, type SeatInfo } from './layout'
import { useScene } from './sceneStore'

const CELL_W = 128
const CELL_H = 64
const PER_ROW = 16

function labelAtlas(seats: SeatInfo[], cols: number, rows: number) {
  const c = document.createElement('canvas')
  c.width = CELL_W * cols
  c.height = CELL_H * rows
  const ctx = c.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  seats.forEach((s, i) => {
    const x = (i % cols) * CELL_W
    const y = Math.floor(i / cols) * CELL_H
    ctx.fillStyle = 'rgba(13,8,9,0.85)'
    ctx.beginPath()
    ctx.roundRect(x + 14, y + 10, CELL_W - 28, CELL_H - 20, 14)
    ctx.fill()
    let size = 38
    ctx.font = `700 ${size}px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif`
    while (size > 22 && ctx.measureText(s.id).width > CELL_W - 40) {
      size -= 2
      ctx.font = `700 ${size}px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif`
    }
    ctx.fillStyle = '#fff'
    ctx.fillText(s.id, x + CELL_W / 2, y + CELL_H / 2 + 1)
  })
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const vertex = `
  attribute vec2 aCell;
  attribute vec3 aTint;
  attribute float aAlpha;
  uniform vec2 uGrid;
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    vUv = (uv + aCell) / uGrid;
    vTint = aTint;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`
const fragment = `
  uniform sampler2D uMap;
  uniform float uFade;
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    gl_FragColor = vec4(t.rgb * vTint, t.a * vAlpha * uFade);
    #include <colorspace_fragment>
  }
`

export function SeatLabels({ occupied, blocked, selected }: { occupied: Set<string>; blocked: Set<string>; selected: string[] }) {
  const { seats } = useLayout()
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const cols = Math.max(1, Math.min(PER_ROW, seats.length))
  const rows = Math.max(1, Math.ceil(seats.length / cols))
  const map = useMemo(() => labelAtlas(seats, cols, rows), [seats, cols, rows])
  useEffect(() => () => map.dispose(), [map])
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.88, 0.44)
    const cells = new Float32Array(seats.length * 2)
    seats.forEach((_, i) => {
      cells[i * 2] = i % cols
      cells[i * 2 + 1] = rows - 1 - Math.floor(i / cols)
    })
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2))
    g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(seats.length * 3).fill(1), 3))
    g.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(new Float32Array(seats.length).fill(1), 1))
    return g
  }, [seats, cols, rows])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: map }, uFade: { value: 0 }, uGrid: { value: new THREE.Vector2(cols, rows) } },
      }),
    [map, cols, rows],
  )

  useLayoutEffect(() => {
    mesh.current.layers.set(1)
    const o = new THREE.Object3D()
    seats.forEach((s, i) => {
      o.position.set(s.position[0], s.position[1] + 1.32, s.position[2] + 0.6)
      o.rotation.set(-0.75, 0, 0)
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [seats, geometry])

  useEffect(() => {
    const tint = geometry.getAttribute('aTint') as THREE.InstancedBufferAttribute
    const alpha = geometry.getAttribute('aAlpha') as THREE.InstancedBufferAttribute
    const sel = new Set(selected)
    seats.forEach((s, i) => {
      if (sel.has(s.id)) {
        tint.setXYZ(i, 1, 0.72, 0.32)
        alpha.setX(i, 1)
      } else if (occupied.has(s.id) || blocked.has(s.id)) {
        tint.setXYZ(i, 0.6, 0.6, 0.6)
        alpha.setX(i, 0.28)
      } else {
        tint.setXYZ(i, 1, 1, 1)
        alpha.setX(i, 0.95)
      }
    })
    tint.needsUpdate = true
    alpha.needsUpdate = true
  }, [seats, geometry, occupied, blocked, selected])

  useFrame((_, dt) => {
    const { showNumbers, mode } = useScene.getState()
    const target = showNumbers && mode === 'overview' ? 1 : 0
    const u = (mesh.current.material as THREE.ShaderMaterial).uniforms.uFade
    u.value += (target - u.value) * (1 - Math.exp(-dt * 8))
    mesh.current.visible = u.value > 0.01
  })

  return <instancedMesh ref={mesh} args={[geometry, material, seats.length]} frustumCulled={false} renderOrder={2} />
}
