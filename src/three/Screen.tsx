import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mediaUrl } from '../lib/base'
import { useLayout } from './layout'
import { sceneLevel, useScene } from './sceneStore'
import { useScreenPortal } from './screenPortal'
import { radialTexture, screenTitleTexture } from './textures'

const vertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPlay;
  uniform sampler2D uTitle;
  uniform sampler2D uImage;
  uniform float uHasImage;
  uniform float uWaiting;
  uniform float uImageAspect;
  uniform float uScreenAspect;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  // object-fit: cover — espelha src/three/screenCover.ts
  vec2 coverUV(vec2 uv, float imageAspect, float screenAspect) {
    if (imageAspect > screenAspect) {
      float scale = screenAspect / imageAspect;
      return vec2(uv.x * scale + (1.0 - scale) * 0.5, uv.y);
    }
    float scale = imageAspect / screenAspect;
    float pad = (1.0 - scale) * 0.5;
    float y0 = pad;
    if (imageAspect < 1.0) y0 = clamp(pad - 0.24, 0.0, 1.0 - scale);
    return vec2(uv.x, uv.y * scale + y0);
  }

  void main() {
    vec2 uv = vUv;
    vec2 c = (uv - 0.5) * vec2(uScreenAspect, 1.0);

    vec3 idle = vec3(0.78, 0.76, 0.72) * (0.55 + 0.45 * smoothstep(1.5, 0.1, length(c * vec2(0.55, 1.0))));
    float title = texture2D(uTitle, uv).a;
    idle = mix(idle, vec3(0.06, 0.055, 0.05), title * 0.92);

    float t = uTime;
    vec3 film;
    float flicker = 1.0;
    if (uHasImage < 0.5) {
      vec2 q = vec2(fbm(uv * 2.2 + vec2(t * 0.03, 0.0)), fbm(uv * 2.2 + vec2(5.2, t * 0.025)));
      float n = fbm(uv * vec2(3.2, 1.8) + q * 1.6 + vec2(t * 0.02, -t * 0.015));
      film = mix(uC1, uC2, smoothstep(0.25, 0.75, n));
      film = mix(film, uC3, smoothstep(0.55, 0.9, n + q.x * 0.25) * 0.85);
      float horizon = smoothstep(0.02, 0.0, abs(uv.y - 0.42 - 0.03 * sin(uv.x * 6.0 + t * 0.2)));
      film += uC3 * horizon * 0.35;
      film *= 0.55 + 0.7 * smoothstep(0.1, 0.85, q.y);
      film *= 1.0 - 0.35 * length(c * vec2(0.4, 0.9));
      film += (hash(uv * vec2(1931.0, 811.0) + fract(t * 7.0)) - 0.5) * 0.07;
      flicker = 0.97 + 0.03 * sin(t * 37.0);

    } else {
      vec2 iuv = coverUV(uv, uImageAspect, uScreenAspect);
      vec3 img = texture2D(uImage, iuv).rgb;
      film = img * (1.0 - 0.08 * length(c * vec2(0.35, 0.8)));
      flicker = 1.0;
    }

    vec3 col = mix(idle, film * flicker, uPlay * (1.0 - uWaiting));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

interface Props {
  palette: [string, string, string]
  caption: string
  image?: string
}

export function Screen({ palette, caption, image }: Props) {
  const frame = useLayout().screen
  const title = useMemo(() => screenTitleTexture('Cinez', caption), [caption])
  const halo = useMemo(() => radialTexture('rgba(255,236,210,1)'), [])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uPlay: { value: 0 },
          uTitle: { value: title },
          uImage: { value: null as THREE.Texture | null },
          uHasImage: { value: 0 },
          uWaiting: { value: 0 },
          uImageAspect: { value: 16 / 9 },
          uScreenAspect: { value: frame.width / frame.height },
          uC1: { value: new THREE.Color(palette[0]) },
          uC2: { value: new THREE.Color(palette[1]) },
          uC3: { value: new THREE.Color(palette[2]) },
        },
      }),
    [title, palette, frame.width, frame.height],
  )
  const screen = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null!)
  const corner = useRef([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()])
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useEffect(() => () => useScreenPortal.getState().setPoints(null), [])
  useEffect(() => () => material.dispose(), [material])

  useEffect(() => {
    const uniforms = screen.current.material.uniforms
    uniforms.uHasImage.value = 0
    uniforms.uWaiting.value = image ? 1 : 0
    if (!image) return
    let tex: THREE.Texture | undefined
    let alive = true
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(
      mediaUrl(image),
      (t) => {
        if (!alive) return t.dispose()
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        t.generateMipmaps = true
        t.minFilter = THREE.LinearMipmapLinearFilter
        tex = t
        uniforms.uImage.value = t
        uniforms.uImageAspect.value = t.image.width / t.image.height
        uniforms.uHasImage.value = 1
        uniforms.uWaiting.value = 0
      },
      undefined,
      () => alive && (uniforms.uWaiting.value = 0),
    )
    return () => {
      alive = false
      tex?.dispose()
    }
  }, [image, material])
  useEffect(() => () => title.dispose(), [title])
  useEffect(() => () => halo.dispose(), [halo])

  const haloMat = useRef<THREE.MeshBasicMaterial>(null!)
  const filmTint = useMemo(() => new THREE.Color(palette[1]).lerp(new THREE.Color(palette[2]), 0.4), [palette])
  const idleTint = useMemo(() => new THREE.Color('#ffe9cf'), [])

  useFrame((state, dt) => {
    const playing = useScene.getState().playing ? 1 : 0
    sceneLevel.screen += (playing - sceneLevel.screen) * (1 - Math.exp(-dt * 1.2))
    const uniforms = screen.current.material.uniforms
    if (!calm) uniforms.uTime.value += dt
    uniforms.uPlay.value = sceneLevel.screen
    haloMat.current.color.copy(idleTint).lerp(filmTint, sceneLevel.screen)
    haloMat.current.opacity = 0.1 + 0.1 * sceneLevel.lights

    const portal = useScreenPortal.getState()
    const seated = useScene.getState().mode === 'pov' || useScene.getState().mode === 'show'
    if (!seated) {
      if (portal.points) portal.setPoints(null)
      return
    }
    const mesh = screen.current
    const halfW = frame.width / 2
    const halfH = frame.height / 2
    const locals: [number, number][] = [[-halfW, halfH], [halfW, halfH], [halfW, -halfH], [-halfW, -halfH]]
    const rect = state.gl.domElement.getBoundingClientRect()
    const { width, height } = state.size
    const points = locals.map(([x, y], index) => {
      const projected = corner.current[index].set(x, y, 0).applyMatrix4(mesh.matrixWorld).project(state.camera)
      return {
        x: rect.left + (projected.x * 0.5 + 0.5) * width,
        y: rect.top + (-projected.y * 0.5 + 0.5) * height,
      }
    })
    const prev = portal.points
    const moved = !prev || points.some((point, index) => Math.abs(point.x - prev[index].x) > 1.5 || Math.abs(point.y - prev[index].y) > 1.5)
    if (moved && points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) portal.setPoints(points)
  })

  return (
    <group position={[0, frame.y, frame.z]}>
      <mesh ref={screen} material={material}>
        <planeGeometry args={[frame.width, frame.height]} />
      </mesh>
      <mesh position-z={0.05} scale={[frame.width * 1.7, frame.height * 2.4, 1]}>
        <planeGeometry />
        <meshBasicMaterial
          ref={haloMat}
          map={halo}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}
