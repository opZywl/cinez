import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useLayout, type SeatInfo } from './layout'
import { useScene } from './sceneStore'
import { DISPLAY_FONT, paintedTexture } from './textures'

const CELL_W = 128
const CELL_H = 64
const PER_ROW = 16

const TINT = {
  free: new THREE.Color('#ffffff'),
  taken: new THREE.Color('#a29ca8'),
  shut: new THREE.Color('#7d7783'),
  mine: new THREE.Color('#1a130a'),
}

function labelAtlas(seats: SeatInfo[], cols: number, rows: number) {
  const font = (size: number) => `${size}px ${DISPLAY_FONT}`
  const texture = paintedTexture(CELL_W * cols, CELL_H * rows, (ctx) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 9
    seats.forEach((seat, i) => {
      const x = ((i % cols) + 0.5) * CELL_W
      const y = Math.floor(i / cols) * CELL_H
      let size = 58
      ctx.font = font(size)
      const wide = ctx.measureText(seat.id).width
      if (wide > CELL_W - 16) ctx.font = font(size = (size * (CELL_W - 16)) / wide)
      const base = y + CELL_H / 2 + size * 0.36
      ctx.strokeStyle = '#0f0'
      ctx.strokeText(seat.id, x, base)
      ctx.fillStyle = '#ff0'
      ctx.fillText(seat.id, x, base)
    })
  }, [font(58)])
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = 4
  return texture
}

const vertex = `
  attribute vec2 aCell;
  attribute vec3 aSpot;
  attribute vec4 aTint;
  uniform vec2 uGrid;
  varying vec2 vUv;
  varying vec4 vTint;
  void main() {
    vUv = (uv + aCell) / uGrid;
    vTint = aTint;
    vec4 view = viewMatrix * vec4(aSpot, 1.0);
    view.xyz += vec3(position.xy, 0.0) - normalize(view.xyz) * 0.3;
    gl_Position = projectionMatrix * view;
  }
`

const fragment = `
  uniform sampler2D uMap;
  uniform float uFade;
  varying vec2 vUv;
  varying vec4 vTint;
  void main() {
    vec2 ink = texture2D(uMap, vUv, -0.6).rg;
    float edge = ink.g * vTint.a;
    gl_FragColor = vec4(vTint.rgb * ink.r / max(edge, ink.r + 1e-4), max(ink.r, edge) * uFade);
    #include <colorspace_fragment>
  }
`

export function SeatLabels({ occupied, blocked, selected }: { occupied: Set<string>; blocked: Set<string>; selected: string[] }) {
  const { seats } = useLayout()
  const mesh = useRef<THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null!)
  const cols = Math.max(1, Math.min(PER_ROW, seats.length))
  const rows = Math.max(1, Math.ceil(seats.length / cols))
  const map = useMemo(() => labelAtlas(seats, cols, rows), [seats, cols, rows])
  useEffect(() => () => map.dispose(), [map])
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(0.74, 0.37)
    const cells = seats.flatMap((_, i) => [i % cols, rows - 1 - Math.floor(i / cols)])
    const spots = seats.flatMap(({ position: [x, y, z] }) => [x, y + 0.8, z + 0.5])
    plane.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 2))
    plane.setAttribute('aSpot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 3))
    plane.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(seats.length * 4).fill(1), 4))
    return plane
  }, [seats, cols, rows])
  useEffect(() => () => geometry.dispose(), [geometry])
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
  useEffect(() => () => material.dispose(), [material])

  useLayoutEffect(() => mesh.current.layers.set(1), [])

  useEffect(() => {
    const tint = geometry.getAttribute('aTint') as THREE.InstancedBufferAttribute
    const mine = new Set(selected)
    seats.forEach(({ id }, i) => {
      const color = mine.has(id) ? TINT.mine : occupied.has(id) ? TINT.taken : blocked.has(id) ? TINT.shut : TINT.free
      tint.setXYZW(i, color.r, color.g, color.b, color === TINT.free ? 0.5 : 0)
    })
    tint.needsUpdate = true
  }, [seats, geometry, occupied, blocked, selected])

  useFrame((_, dt) => {
    const { showNumbers, mode } = useScene.getState()
    const target = showNumbers && mode === 'overview' ? 1 : 0
    const fade = mesh.current.material.uniforms.uFade
    fade.value += (target - fade.value) * (1 - Math.exp(-dt * 8))
    mesh.current.visible = fade.value > 0.01
  })

  return <instancedMesh ref={mesh} args={[geometry, material, seats.length]} frustumCulled={false} renderOrder={2} />
}
