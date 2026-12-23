import * as T from 'three'
import { data } from './model'

export function environment(scene: T.Scene) {
  const material = new T.MeshLambertMaterial()
  function batch(geometry: T.BufferGeometry, size: number) {
    const mesh = new T.InstancedMesh(geometry, material, size)
    scene.add(mesh)
    mesh.count = 0
    const obj = new T.Object3D()
    return (color: string, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) => {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.y = -a
      obj.updateMatrix()
      mesh.setColorAt(mesh.count, new T.Color(color))
      mesh.setMatrixAt(mesh.count++, obj.matrix)
    }
  }
  const box = batch(new T.BoxGeometry(), data.trees.length + 200)
  const round = batch(new T.IcosahedronGeometry(1), data.trees.length)
  const pine = batch(new T.ConeGeometry(1, 1, 6), data.trees.length)
  data.trees.forEach(([x, z, h], i) => {
    box('#847965', x, h * 0.22, z, 0.72, h * 0.44, 0.72)
    if (i % 4 === 0) pine('#50967c', x, h * 0.58, z, 3.8, h * 0.93, 3.8, i)
    else round(['#509379', '#82b696', '#72ab8b'][i % 3], x, h * 0.61, z, 3.9, h * 0.41, 3.9, i)
  })
  // Rooftop stair enclosures and parapets from the axonometric scheme.
  for (const x of [106, 136, 166, 197, 227, 257]) {
    box('#3b4d71', x, 25.6, -29, 12, 3.6, 10)
    box('#8296b6', x, 27.5, -29, 12.4, 0.35, 10.4)
  }
  for (const x of [-282, -217, -156, -104]) {
    box('#3a4a6d', x, 25.1, -13, 11, 2.6, 9)
    box('#7186a8', x, 26.55, -13, 11.4, 0.3, 9.4)
  }
  for (const x of [-47, 61]) {
    box('#435276', x, 15, 8, 18, 2.8, 38)
    box('#7186a8', x, 16.5, 8, 18.5, 0.35, 38.5)
  }
  for (let x = -6; x <= 16; x += 4) box('#b8c7d9', x, 5, 18.9, 0.8, 10, 1)
  box('#637b9d', 5, 10.3, 19, 26, 0.75, 3)
  for (const [x, z, a] of data.doors) {
    box('#314461', x, 1.8, z, 3, 3.6, 0.6, a)
    box('#799ac3', x, 3.8, z, 5, 0.42, 4, a)
    box('#b3c2d4', x, 0.24, z, 5, 0.48, 3.9, a)
  }
  for (const x of [-19, 33])
    for (const z of [42, 65, 95, 116]) {
      box('#506179', x, 2.5, z, 0.32, 5, 0.32)
      box('#fff2c9', x, 5, z, 0.9, 1, 0.9)
      box('#b7805a', x, 0.58, z + 4, 0.85, 0.35, 3.1)
      for (const d of [3, 5]) box('#364564', x, 0.24, z + d, 0.65, 0.48, 0.24)
    }
  return material
}
