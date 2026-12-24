import * as THREE from 'three'
import type { Vec3 } from './layout'

export function sheet<K extends string>(sizes: Record<K, number>) {
  const position: number[] = []
  const normal: number[] = []
  const index: number[] = []
  const names = Object.keys(sizes) as K[]
  const extra = Object.fromEntries(names.map((name) => [name, [] as number[]])) as Record<K, number[]>
  const [ab, ad, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return {
    quad(corners: [Vec3, Vec3, Vec3, Vec3], toward: Vec3, data: Record<K, number[] | number[][]>) {
      const [a, b, , d] = corners
      n.crossVectors(ab.fromArray(b).sub(ad.fromArray(a)), ad.fromArray(d).sub(new THREE.Vector3(...a))).normalize()
      const flip = n.x * toward[0] + n.y * toward[1] + n.z * toward[2] < 0
      if (flip) n.negate()
      const first = position.length / 3
      corners.forEach((corner, i) => {
        position.push(...corner)
        normal.push(n.x, n.y, n.z)
        for (const name of names) {
          const value = data[name]
          extra[name].push(...((Array.isArray(value[0]) ? value[i] : value) as number[]))
        }
      })
      const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]
      index.push(...order.map((k) => first + k))
    },
    build() {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
      for (const name of names) geometry.setAttribute(name, new THREE.Float32BufferAttribute(extra[name], sizes[name]))
      geometry.setIndex(index)
      return geometry
    },
  }
}
