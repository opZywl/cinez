import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { useLayout } from './layout'
import { sceneLevel, useScene } from './sceneStore'

RectAreaLightUniformsLib.init()

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt))

export function Lights({ palette }: { palette: [string, string, string] }) {
  const layout = useLayout()
  const { room, screen, scale } = layout
  const ambient = useRef<THREE.AmbientLight>(null!)
  const wash = useRef<THREE.Group>(null!)
  const screenLight = useRef<THREE.RectAreaLight>(null!)
  const seatLight = useRef<THREE.PointLight>(null!)

  const idle = useMemo(() => new THREE.Color('#fff1de'), [])
  const film = useMemo(() => new THREE.Color(palette[1]).lerp(new THREE.Color(palette[2]), 0.35), [palette])

  useFrame(({ scene }, dt) => {
    const { lights, focusSeat, mode } = useScene.getState()
    sceneLevel.lights = damp(sceneLevel.lights, lights, 1.4, dt)
    const L = sceneLevel.lights

    ambient.current.intensity = 0.1 + 0.48 * L
    scene.environmentIntensity = 0.08 + 0.48 * L
    wash.current.children.forEach((l) => ((l as THREE.PointLight).intensity = 22 * L))

    screenLight.current.color.copy(idle).lerp(film, sceneLevel.screen)
    screenLight.current.intensity = 2.2 + 1.2 * (1 - sceneLevel.screen) * L

    const seat = focusSeat ? layout.byId.get(focusSeat) : undefined
    const want = seat && (mode === 'focus' || mode === 'pov') ? 6 : 0
    if (seat) seatLight.current.position.set(seat.position[0], seat.position[1] + 2.4, seat.position[2] - 0.6)
    seatLight.current.intensity = damp(seatLight.current.intensity, want, 3, dt)
  })

  const W = room.halfWidth - 1.35
  return (
    <>
      <ambientLight ref={ambient} color="#ffdcc4" />
      <group ref={wash}>
        {layout.wash.flatMap((z) =>
          [-1, 1].map((s) => (
            <pointLight
              key={`${z}${s}`}
              position={[s * W, Math.min(room.height - 1, 4.8 + z * 0.19), z]}
              color="#ffbf86"
              distance={14 * scale}
              decay={2}
            />
          )),
        )}
      </group>
      <rectAreaLight
        ref={screenLight}
        position={[0, screen.y, screen.z + 0.2]}
        width={screen.width}
        height={screen.height}
        rotation-y={0}
        onUpdate={(l) => l.lookAt(0, screen.y, room.back)}
      />
      <pointLight ref={seatLight} color="#ffb257" distance={5} decay={2} intensity={0} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.5} color="#fff2e0" position={[0, 4, -10]} scale={[14, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffb47a" position={[-9, 4, 6]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffb47a" position={[9, 4, 6]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
      </Environment>
    </>
  )
}
