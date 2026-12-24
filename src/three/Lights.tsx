import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { easeFilm } from './film'
import { useLayout } from './layout'
import { light } from './light'
import type { RoomMood } from './roomMood'
import { sceneLevel, useScene } from './sceneStore'

const NIGHT = new THREE.Color('#ccd0e6')
const GUIDE = new THREE.Color('#fff3da')

export function Lights({ mood }: { mood: RoomMood }) {
  const { screen } = useLayout()
  const house = useMemo(() => new THREE.Color(mood.light), [mood.light])
  const slit = useMemo(() => new THREE.Color(mood.led), [mood.led])

  useFrame((_, dt) => {
    const { lights, mode } = useScene.getState()
    const seated = mode === 'focus' || mode === 'pov' || mode === 'show'
    const goal = seated ? lights * 0.12 : lights
    const step = Math.min(dt, 0.1)
    sceneLevel.lights += (goal - sceneLevel.lights) * (1 - Math.exp(-step * 2.2))
    const level = sceneLevel.lights
    easeFilm(1 - Math.exp(-step * 2.4))
    light.uFrame.value.set(screen.width / 2, screen.height / 2, screen.y, screen.z)
    light.uFilmLevel.value = 0.25 + 0.75 * sceneLevel.screen
    light.uFill.value.copy(NIGHT).multiplyScalar(0.3 + 0.7 * level)
    light.uHouse.value.copy(house).multiplyScalar(level)
    light.uSlit.value.copy(slit).multiplyScalar(0.08 + 0.92 * level)
    light.uGuide.value.copy(GUIDE).multiplyScalar(0.45 + 0.4 * level)
  })
  return null
}
