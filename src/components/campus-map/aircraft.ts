import * as T from 'three'
import { aircraft, type Point } from './model'

type Vertex = [number, number, number]
type Section = [z: number, y: number, width: number, height: number, color: number]

// One vertex-coloured mesh for the entire exhibit. The nose points towards -Z.
export function createAircraft() {
  const vertices: number[] = [],
    colors: number[] = []
  const sky = 0x52ccff,
    blue = 0x168de3,
    deep = 0x0752a2,
    ice = 0xa6eaff,
    white = 0xf8fbff
  const glass = 0x143761,
    metal = 0x506580,
    black = 0x142038,
    red = 0xe73646
  const tint = new T.Color()
  function face(color: number, ...points: Vertex[]) {
    tint.setHex(color)
    for (let i = 2; i < points.length; i++) {
      vertices.push(...points[0], ...points[i - 1], ...points[i])
      for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b)
    }
  }
  function hull(x: number, sections: Section[]) {
    let prev: Vertex[] = []
    for (const [z, y, w, h, color] of sections) {
      const ring = Array.from({ length: 12 }, (_, i): Vertex => {
        const a = (i * Math.PI) / 6
        return [x + w * Math.cos(a), y + h * Math.sin(a), z]
      })
      prev.forEach((p, i) => {
        const j = (i + 1) % ring.length
        face(color, p, prev[j], ring[j], ring[i])
      })
      prev = ring
    }
  }
  function plate(rim: Vertex[], color: number, side: number, offset: Vertex) {
    const bottom = rim.map(([x, y, z]): Vertex => [x + offset[0], y + offset[1], z + offset[2]])
    face(color, ...rim)
    face(side, ...bottom)
    rim.forEach((p, i) => {
      const j = (i + 1) % rim.length
      face(side, p, rim[j], bottom[j], bottom[i])
    })
  }
  function disk(y: number, rx: number, rz: number, color: number, x = 0, z = 0) {
    face(
      color,
      ...Array.from({ length: 48 }, (_, i): Vertex => {
        const a = (i * Math.PI) / 24
        return [x + rx * Math.cos(a), y, z + rz * Math.sin(a)]
      }),
    )
  }
  disk(0.045, 9.4, 9.4, 0x647b98)
  disk(0.065, 9.1, 9.1, 0xf4faff)
  disk(0.085, 8.83, 8.83, 0x354b68)
  disk(0.1, 5.8, 3, 0x233750, -0.55, 2)
  disk(0.11, 2.2, 7.45, 0x233750, -0.55, 0.4)

  hull(0, [
    [-11, 2.15, 0, 0, white],
    [-9.1, 2.24, 0.68, 0.6, white],
    [-7.55, 2.34, 0.94, 0.88, white],
    [-5, 2.48, 1.09, 1, blue],
    [-2.8, 2.52, 1.32, 1.03, sky],
    [0.4, 2.46, 1.85, 0.88, sky],
    [4, 2.45, 1.45, 0.65, blue],
    [6.5, 2.35, 0.58, 0.48, sky],
    [9.6, 2.35, 0.32, 0.3, sky],
    [10.9, 2.35, 0, 0, blue],
  ])
  hull(0, [
    [-7.25, 2.96, 0, 0, glass],
    [-6, 3.27, 0.63, 0.66, glass],
    [-5.83, 3.28, 0.68, 0.7, ice],
    [-4.85, 3.27, 0.73, 0.84, glass],
    [-3.7, 3.3, 0.57, 0.52, 0x295b88],
    [-2.85, 3.27, 0, 0, sky],
  ])

  function wheel(x: number, z: number) {
    plate(
      [
        [x - 0.09, 0.53, z - 0.09],
        [x + 0.09, 0.53, z - 0.09],
        [x + 0.09, 2, z - 0.09],
        [x - 0.09, 2, z - 0.09],
      ],
      metal,
      metal,
      [0, 0, 0.18],
    )
    for (const [radius, width, color] of [
      [0.46, 0.17, black],
      [0.22, 0.18, 0x64bbbd],
    ]) {
      const rim = Array.from({ length: 10 }, (_, i): Vertex => [
        x - width,
        0.55 + radius * Math.cos((i * Math.PI) / 5),
        z + radius * Math.sin((i * Math.PI) / 5),
      ])
      plate(rim, color, color, [2 * width, 0, 0])
    }
  }
  wheel(0, -5.65)
  for (const s of [-1, 1]) {
    const wing = (y: number, ...points: Point[]): Vertex[] => points.map(([x, z]) => [s * x, y, z])
    const fin = (x: number, ...points: Point[]): Vertex[] => points.map(([z, y]) => [s * x, y, z])
    plate(
      wing(2.62, [0.66, -5.8], [2.32, -1.2], [7.46, 3.26], [7.46, 4.94], [2.1, 4.28], [0.65, 3.3]),
      sky,
      deep,
      [0, -0.26, 0],
    )
    face(blue, ...wing(2.64, [2.32, -1.2], [4.6, 0.82], [3.1, 1.35], [1.8, 0.6]))
    face(blue, ...wing(2.64, [4.7, 4.57], [5.1, 2.9], [6.45, 2.42], [7.46, 3.26], [7.46, 4.94]))
    hull(s * 7.46, [
      [2.42, 2.51, 0, 0, white],
      [2.8, 2.51, 0.13, 0.13, white],
      [4.98, 2.51, 0.12, 0.12, ice],
      [5, 2.51, 0, 0, deep],
    ])
    plate(wing(2.36, [1.65, 4.32], [5.05, 7.36], [4.84, 8.54], [1.9, 7.77]), blue, deep, [0, -0.2, 0])
    face(sky, ...wing(2.38, [1.65, 4.32], [3.4, 5.9], [2.85, 8], [1.9, 7.77]))
    hull(s * 1.4, [
      [-1.85, 1.94, 0, 0, black],
      [-1.82, 1.94, 0.86, 0.77, black],
      [1.5, 2, 0.86, 0.87, deep],
      [4.25, 2.2, 0.84, 0.88, blue],
      [6.5, 2.22, 0.79, 0.8, metal],
      [7.75, 2.22, 0.65, 0.67, 0x35465c],
      [7.78, 2.22, 0.55, 0.57, metal],
      [7.79, 2.22, 0, 0, black],
    ])
    plate(fin(1.94, [2, 2.55], [5.03, 5.95], [6.34, 5.95], [6.63, 2.53]), blue, deep, [-s * 0.18, 0, 0])
    for (const x of [1.95, 1.75]) {
      face(white, ...fin(x, [4.64, 5.52], [5.03, 5.95], [6.34, 5.95], [6.38, 5.52]))
      face(sky, ...fin(x, [2.1, 2.6], [3.8, 4.5], [6.55, 3.26], [6.61, 2.6]))
    }
    // White-edged stars on both fins and the upper wing panels.
    for (const [r, color, h] of [
      [0.64, white, 0.01],
      [0.45, red, 0.025],
    ]) {
      for (let i = 0; i < 5; i++) {
        const rays = [2 * i, 2 * i + 1, 2 * i + 2].map((k): Point => {
          const a = (k * Math.PI) / 5,
            d = k % 2 ? r * 0.43 : r
          return [d * Math.sin(a), d * Math.cos(a)]
        })
        face(color, ...wing(2.65 + h, [6.1, 3.74], ...rays.map(([u, v]): Point => [6.1 + u, 3.74 - v])))
        for (const x of [1.96 + h, 1.74 - h])
          face(color, ...fin(x, [5.33, 4.62], ...rays.map(([u, v]): Point => [5.33 + u, 4.62 + v])))
      }
    }
    // Simplified red 04 on each side of the cockpit.
    for (const [z, y, w, h] of [
      [-7.34, 2.3, 0.38, 0.09],
      [-7.34, 2.76, 0.38, 0.09],
      [-7.34, 2.3, 0.09, 0.55],
      [-7.05, 2.3, 0.09, 0.55],
      [-6.82, 2.5, 0.09, 0.35],
      [-6.82, 2.5, 0.38, 0.09],
      [-6.53, 2.3, 0.09, 0.55],
    ]) {
      const mark = (u: number, v: number): Vertex => [s * (0.99 + (u + 7.34) * 0.07), v, u]
      face(red, mark(z, y), mark(z + w, y), mark(z + w, y + h), mark(z, y + h))
    }
    wheel(1.63 * s, 2.45)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.position.set(aircraft.p[0], 0, aircraft.p[1])
  mesh.scale.setScalar(1.5)
  mesh.rotation.y = 0.07
  return mesh
}
