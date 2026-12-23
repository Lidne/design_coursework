import * as T from 'three'
import type { MapPalette } from './theme'
import { data, places } from './model'

export function architecture(scene: T.Scene) {
  const positions: number[] = [],
    slots: number[] = [],
    lines: number[] = [],
    owners: string[] = []
  const ranges = new Map<string, [number, number]>()
  // One palette index per triangle. Positions and picking IDs stay fixed across themes.
  const wall = 0,
    roof = 3,
    glass = 6
  const active = new Set(places.map((p) => p.b))
  for (const b of data.buildings) {
    const start = positions.length,
      t = b.tier
    function tri(slot: number, ...coords: number[]) {
      positions.push(...coords)
      slots.push(slot)
      owners.push(b.id)
    }
    for (const [h, rings] of b.parts) {
      const vectors = rings.map((r) => r.map(([x, z]) => new T.Vector2(x, z)))
      const points = vectors.flat()
      for (const face of T.ShapeUtils.triangulateShape(vectors[0], vectors.slice(1))) {
        tri(roof + t, ...face.reverse().flatMap((i) => [points[i].x, h, points[i].y]))
      }
      for (const ring of rings)
        ring.forEach(([x, z], i) => {
          const [u, v] = ring[(i + 1) % ring.length]
          const len = Math.hypot(u - x, v - z)
          function band(low: number, high: number, c: number) {
            tri(c, x, low, z, u, low, v, x, high, z)
            tri(c, u, low, v, u, high, v, x, high, z)
          }
          let y = 0
          if (t) lines.push(x, h + 0.08, z, u, h + 0.08, v)
          if (len > 8 && h > 7 && (t || active.has(b.id))) {
            const floors = Math.min(10, Math.round(h / 3.5))
            for (let j = 1; j < floors; j++) {
              const next = (j * h) / floors
              band(y, next, wall + t)
              band(next, next + 1.1, glass + t)
              y = next + 1.1
            }
          }
          band(y, h, wall + t)
        })
    }
    ranges.set(b.id, [start, positions.length])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const attr = new T.BufferAttribute(new Float32Array(positions.length), 3)
  geo.setAttribute('color', attr)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  scene.add(mesh)
  const edge = new T.BufferGeometry()
  edge.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  const outline = new T.LineBasicMaterial({ transparent: true, opacity: 0.72 })
  scene.add(new T.LineSegments(edge, outline))
  let colors: T.Color[] = []
  const blue = new T.Color(),
    color = new T.Color()
  const weights = new Map<string, number>()
  function recolor(start: number, end: number, weight: number) {
    for (let i = start; i < end; i += 9) {
      color.copy(colors[slots[i / 9]]).lerp(blue, weight)
      for (let v = i / 3; v < i / 3 + 3; v++) attr.setXYZ(v, color.r, color.g, color.b)
    }
    attr.needsUpdate = true
  }
  return {
    applyTheme(palette: MapPalette) {
      colors = [...palette.walls, ...palette.roofs, ...palette.windows].map((c) => new T.Color(c))
      blue.set(palette.selected)
      outline.color.set(palette.edge)
      for (const [id, [a, b]] of ranges) recolor(a, b, weights.get(id) ?? 0)
    },
    mesh,
    owners,
    highlight(target: Map<string, number>, step: number) {
      let moving = false
      for (const [id, [a, b]] of ranges) {
        const old = weights.get(id) ?? 0,
          goal = target.get(id) ?? 0
        if (old === goal) continue
        const value = old + T.MathUtils.clamp(goal - old, -step, step)
        moving ||= value !== goal
        weights.set(id, value)
        recolor(a, b, value)
      }
      return moving
    },
  }
}
