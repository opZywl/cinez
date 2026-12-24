import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useLayout, type Layout, type Vec3 } from './layout'
import { filmChunk, finish, finishChunk, light } from './light'

const vertex = `
  varying vec3 vPos;
  varying vec3 vFace;
  varying float vFold;
  attribute float aFold;
  void main() {
    vPos = position;
    vFace = normal;
    vFold = aFold;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const fragment = `
  uniform vec3 uCloth;
  uniform vec3 uFill;
  uniform sampler2D uGrain;
  varying vec3 vPos;
  varying vec3 vFace;
  varying float vFold;
  ${filmChunk}
  ${finishChunk}

  void main() {
    vec3 n = normalize(gl_FrontFacing ? vFace : -vFace);
    float grain = 0.8 + 0.4 * texture2D(uGrain, vec2(vPos.x + vPos.z, vPos.y) * 0.8).r;
    vec2 away = vPos.xy - vec2(0.0, uFrame.z);
    vec2 outside = max(abs(away) - uFrame.xy, 0.0);
    float behind = 1.0 - smoothstep(uFrame.w, uFrame.w + 0.4, vPos.z);
    vec2 inward = -sign(away) * step(0.001, outside);
    float facing = 0.4 + 0.6 * max(dot(n.xy, normalize(inward + 1e-4)), 0.0);
    float spill = exp(-length(outside) * 1.1) * facing * 0.16;
    float amount = mix(pow(received(filmFlux(vPos), n), 1.4) * 1.7, spill, behind);
    vec3 color = uCloth * uFill * 0.8 + filmColor(vPos, n) * amount * uFilmLevel;
    gl_FragColor = vec4(shoulder(color * grain * vFold), 1.0);
    ${finish}
  }
`

function pleats(folds: number, profile: (u: number, wave: number) => [number, number], low: number, high: number) {
  const steps = folds * 12
  const geometry = new THREE.PlaneGeometry(1, 1, steps, 1)
  const { uv, position } = geometry.attributes
  const depth = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i)
    const phase = u * folds * Math.PI * 2 + Math.sin(u * folds * 1.7) * 0.35
    const wave = Math.sin(phase) + 0.16 * Math.sin(phase * 2 + 0.6)
    const [x, z] = profile(u, wave)
    position.setXYZ(i, x, uv.getY(i) ? high : low, z)
    depth[i] = 0.3 + 0.7 * THREE.MathUtils.smoothstep(wave, -1.1, 0.7)
  }
  geometry.setAttribute('aFold', new THREE.BufferAttribute(depth, 1))
  geometry.computeVertexNormals()
  return geometry
}

function buildDrapes({ room, screen }: Layout) {
  const W = room.halfWidth
  const count = (length: number) => Math.round(length / 0.46)
  const back = screen.z - 0.36
  const top = room.height
  const panels = [pleats(count(W * 2), (u, wave) => [(u - 0.5) * W * 2, back + wave * 0.1], 0, top)]
  for (const side of [-1, 1]) {
    const length = 4.3
    panels.push(pleats(count(length), (u, wave) => {
      const along = side > 0 ? 1 - u : u
      return [side * (W - 0.2 - wave * 0.1), back + 0.1 + (1 - along) * length]
    }, 0, top))
  }
  const merged = mergeGeometries(panels)!
  panels.forEach((panel) => panel.dispose())
  return merged
}

export function Drapes({ color, grain }: { color: string; grain: THREE.Texture }) {
  const layout = useLayout()
  const { screen } = layout
  const cloth = useMemo(() => buildDrapes(layout), [layout])
  useEffect(() => () => cloth.dispose(), [cloth])
  const material = useMemo(
    () => new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: THREE.DoubleSide,
      uniforms: { ...light, uGrain: { value: grain }, uCloth: { value: new THREE.Color(color) } },
    }),
    [color, grain],
  )
  useEffect(() => () => material.dispose(), [material])
  const mask: Vec3 = [screen.width + 0.5, screen.height + 0.5, 1]
  return (
    <group>
      <mesh geometry={cloth} material={material} frustumCulled={false} />
      <mesh position={[0, screen.y, screen.z - 0.02]} scale={mask}>
        <planeGeometry />
        <meshBasicMaterial color="#050406" />
      </mesh>
    </group>
  )
}
