import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mediaUrl } from '../lib/base'
import { filmFromImage, filmFromPalette, showFilm } from './film'
import { useLayout } from './layout'
import { sceneLevel, useScene } from './sceneStore'
import { coverFrame } from './screenCover'
import { useScreenPortal } from './screenPortal'
import { screenTitleTexture } from './textures'

const vertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uCard;
  uniform float uReveal;
  uniform float uAspect;
  uniform vec4 uCover;
  uniform sampler2D uImage;
  uniform sampler2D uTitle;
  uniform vec3 uDeep;
  uniform vec3 uMain;
  uniform vec3 uAccent;

  vec3 card() {
    vec2 p = (vUv - vec2(0.74 + 0.05 * sin(uTime * 0.11), -0.12)) * vec2(uAspect * 0.62, 1.0);
    float light = exp(-dot(p, p) * 1.5);
    float veil = exp(-pow((vUv.x - 0.36 - 0.07 * sin(uTime * 0.07)) * 2.3 + (vUv.y - 0.5) * 0.9, 2.0));
    vec3 color = uDeep * 0.55 + uMain * (0.16 + 0.3 * veil) + uAccent * light * 0.55;
    vec4 title = texture2D(uTitle, vUv);
    return mix(color * (0.2 + 0.8 * uCard), title.rgb, title.a);
  }

  void main() {
    vec3 film = texture2D(uImage, uCover.xy + vUv * uCover.zw).rgb;
    gl_FragColor = vec4(mix(card(), film, uReveal), 1.0);
    #include <colorspace_fragment>
  }
`

const BLANK: [string, string, string] = ['#3a383e', '#7d7a83', '#c9c6cf']

interface Props {
  palette: [string, string, string]
  caption: string
  image?: string
}

export function Screen({ palette, caption, image }: Props) {
  const frame = useLayout().screen
  const aspect = frame.width / frame.height
  const title = useMemo(() => screenTitleTexture(caption), [caption])
  useEffect(() => () => title.dispose(), [title])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uCard: { value: 0 },
          uReveal: { value: 0 },
          uAspect: { value: aspect },
          uCover: { value: new THREE.Vector4(0, 0, 1, 1) },
          uImage: { value: null as THREE.Texture | null },
          uTitle: { value: title },
          uDeep: { value: new THREE.Color(palette[0]) },
          uMain: { value: new THREE.Color(palette[1]) },
          uAccent: { value: new THREE.Color(palette[2]) },
        },
      }),
    [title, palette, aspect],
  )
  useEffect(() => () => material.dispose(), [material])
  const screen = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null!)
  const corner = useRef([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()])
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useEffect(() => () => useScreenPortal.getState().setPoints(null), [])

  useEffect(() => {
    const { uImage, uCover, uCard } = screen.current.material.uniforms
    const fallback = () => {
      uCard.value = 1
      showFilm(filmFromPalette(palette))
    }
    if (!image) return fallback()
    showFilm(filmFromPalette(BLANK))
    let loaded: THREE.Texture | undefined
    let alive = true
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(mediaUrl(image), (texture) => {
      if (!alive) return texture.dispose()
      const { width, height } = texture.image
      const cover = coverFrame(width / height, aspect)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 8
      loaded = texture
      uImage.value = texture
      uCover.value.set(cover.u, cover.v, cover.width, cover.height)
      showFilm(filmFromImage(texture.image as HTMLImageElement, aspect) ?? filmFromPalette(palette))
    }, undefined, () => alive && fallback())
    return () => {
      alive = false
      loaded?.dispose()
    }
  }, [image, material, palette, aspect])

  useFrame((state, dt) => {
    const { playing, mode } = useScene.getState()
    const uniforms = screen.current.material.uniforms
    sceneLevel.screen += (Number(playing) - sceneLevel.screen) * (1 - Math.exp(-dt * 1.8))
    if (!calm) uniforms.uTime.value += dt
    const shown = uniforms.uImage.value ? sceneLevel.screen : 0
    uniforms.uReveal.value = calm ? shown : THREE.MathUtils.damp(uniforms.uReveal.value, shown, 2.6, dt)

    const portal = useScreenPortal.getState()
    if (mode !== 'pov' && mode !== 'show') {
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
    <mesh ref={screen} material={material} position={[0, frame.y, frame.z]}>
      <planeGeometry args={[frame.width, frame.height]} />
    </mesh>
  )
}
