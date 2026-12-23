import * as T from 'three'
import type { MapPalette } from './theme'
import { data, reduced, type Point } from './model'
const underground = new Set(data.tunnelNodes.map((i) => data.nodes[i]))

// Each quad follows one graph edge. Circular caps fill the joins.
function ribbon(points: Point[], radius: number, dashSize: number) {
  const positions: number[] = []
  points.forEach(([x, z], i) => {
    if (!i) return
    const [u, v] = points[i - 1]
    const k = radius / Math.hypot(u - x, v - z)
    const dx = (v - z) * k,
      dz = (x - u) * k
    if (underground.has(points[i - 1]) && underground.has(points[i]) && Math.hypot(x - u, z - v) > 8) {
      // Dashed surface projection of the underground section.
      const count = Math.max(2, Math.floor(Math.hypot(x - u, z - v) / Math.max(4, dashSize * 3)))
      for (let j = 0; j < count; j++) {
        const a = j / count,
          b = (j + 0.58) / count
        const ax = u + (x - u) * a,
          az = v + (z - v) * a,
          bx = u + (x - u) * b,
          bz = v + (z - v) * b
        positions.push(
          ax + dx,
          0,
          az + dz,
          ax - dx,
          0,
          az - dz,
          bx + dx,
          0,
          bz + dz,
          bx + dx,
          0,
          bz + dz,
          ax - dx,
          0,
          az - dz,
          bx - dx,
          0,
          bz - dz,
        )
      }
      return
    }
    positions.push(
      u + dx,
      0,
      v + dz,
      u - dx,
      0,
      v - dz,
      x + dx,
      0,
      z + dz,
      x + dx,
      0,
      z + dz,
      u - dx,
      0,
      v - dz,
      x - dx,
      0,
      z - dz,
    )
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        b = ((j + 1) * Math.PI) / 6
      positions.push(
        x,
        0,
        z,
        x + radius * Math.cos(a),
        0,
        z + radius * Math.sin(a),
        x + radius * Math.cos(b),
        0,
        z + radius * Math.sin(b),
      )
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  return geo
}

export function routeLayer(scene: T.Scene, palette: MapPalette) {
  const meshes = [palette.casing, palette.route].map((color, i) => {
    const mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
    mesh.position.y = 0.36 + i * 0.15
    scene.add(mesh)
    return mesh
  })
  let points: Point[] = []
  let start = 0,
    size = 0
  return {
    applyTheme(next: MapPalette) {
      meshes[0].material.color.set(next.casing)
      meshes[1].material.color.set(next.route)
    },
    clear() {
      meshes.forEach((mesh) => {
        scene.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      })
    },
    draw(next: Point[], now: number, zoom: number) {
      const width = T.MathUtils.clamp(Math.round(5 / zoom) / 2, 1, 4)
      if (next !== points || size !== width) {
        if (next !== points) start = now
        size = width
        points = next
        meshes.forEach((mesh, i) => {
          mesh.geometry.dispose()
          mesh.geometry = ribbon(points, i ? size : size * 1.55, size)
          mesh.visible = points.length > 0
        })
      }
      const fraction = reduced.matches ? 1 : Math.min(1, (now - start) / 550)
      for (const mesh of meshes) {
        const g = mesh.geometry
        g.setDrawRange(0, Math.floor((g.attributes.position.count * fraction) / 3) * 3)
      }
      return points.length > 0 && fraction < 1
    },
  }
}
