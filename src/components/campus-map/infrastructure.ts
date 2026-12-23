import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { data } from './model'

// The stair footprints are also cut from the island's upper surface.
export function stairOpenings() {
  return data.stairs.map(([[x, z], [u, v]]) => {
    const a = Math.atan2(v - z, u - x)
    const dx = -Math.sin(a) * 2.35,
      dz = Math.cos(a) * 2.35
    return new T.Path(
      [
        [x + dx, z + dz],
        [u + dx, v + dz],
        [u - dx, v - dz],
        [x - dx, z - dz],
      ].map(([x, z]) => new T.Vector2(x, -z)),
    )
  })
}

export function infrastructure(scene: T.Scene) {
  const pieces: T.BufferGeometry[] = []
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    slope = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d)
    g.rotateZ(slope).rotateY(-angle).translate(x, y, z)
    const rgb = new T.Color(color)
    g.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        Array.from({ length: g.attributes.position.count }, () => rgb.toArray()).flat(),
        3,
      ),
    )
    pieces.push(g)
  }
  // OSM has the two carriageways on layer 1. Keep the road below at grade.
  const [[northX, northZ], [southX, southZ]] = data.bridge
  const z = (northZ + southZ) / 2
  const end = (northX + southX) / 2
  const elevation = 10
  const profile = [
    [-328, elevation],
    [end, elevation],
    [end + 15, 9],
    [end + 67, 1],
    [end + 82, 0.12],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1],
      [u, v] = profile[i]
    const slope = Math.atan2(v - b, u - a)
    const length = Math.hypot(v - b, u - a)
    function strip(color: number, y: number, offset: number, h: number, w: number) {
      box(color, (a + u) / 2, (v + b) / 2 + y, z + offset, length + 0.04, h, w, 0, slope)
    }
    strip(0x899cb5, -1.1, 0, 2, 31.6)
    strip(0xb4c2d3, -0.1, 0, 0.2, 29)
    strip(0xcdd7e5, 0.36, 0, 0.72, 0.65)
    for (const side of [-1, 1]) {
      strip(0xeef3f9, 0.15, 15 * side, 0.45, 2)
      strip(0x647d9e, 0.85, 15.9 * side, 1.05, 0.38)
      strip(0xffffff, 1.43, 15.9 * side, 0.16, 0.46)
      for (let x = a + 2; x < u - 1; x += 8) {
        for (const lane of [3.6, 7.2, 10.8]) {
          box(0xf8fbff, x, b + (x - a) * Math.tan(slope) + 0.04, z + lane * side, 3.7, 0.07, 0.29, 0, slope)
        }
      }
    }
  }
  for (const x of [-323, end + 6, end + 30]) {
    const h = x < -295 ? 8 : x < -280 ? 7.4 : 4.9
    box(0xa5b3c4, x, h - 0.65, z, 3.3, 1.4, 29)
    for (const side of [-1, 1]) box(0x9faec2, x, h / 2, z + side * 9, 2.8, h, 4.2)
  }
  for (const [[x, z], [u, v]] of data.stairs) {
    const angle = Math.atan2(v - z, u - x)
    const len = Math.hypot(u - x, v - z)
    function local(color: number, s: number, y: number, t: number, w: number, h: number, d: number) {
      box(
        color,
        x + s * Math.cos(angle) - t * Math.sin(angle),
        y,
        z + s * Math.sin(angle) + t * Math.cos(angle),
        w,
        h,
        d,
        angle,
      )
    }
    const count = 18
    for (let j = 0; j < count; j++) {
      const h = 1 + (5 * (j + 1)) / count
      local(j % 2 ? 0x8596ac : 0xb9c6d6, ((j + 0.5) * len) / count, h / 2 - 6, 0, len / count + 0.01, h, 4.7)
    }
    for (const side of [-1, 1]) {
      local(0x506783, len / 2, -2.1, side * 2.4, len + 0.5, 6.2, 0.42)
      local(0xf5f9ff, len / 2, 1.08, side * 2.4, len + 0.5, 0.18, 0.52)
      local(0x526787, len - 0.3, 2, side * 2.4, 0.32, 4, 0.32)
    }
    local(0x203550, 0, -2.5, 0, 0.2, 5, 4.7)
    local(0x1359eb, len - 0.3, 3.75, 0, 0.6, 1.35, 5.5)
    local(0xe0ebfb, len * 0.32, 1.4, 0, len * 0.65, 0.45, 5.4)
    local(0x536d88, len * 0.31, 1.68, 0, len * 0.55, 0.15, 4.55)
  }
  for (const [x, z] of data.lifts) {
    box(0x526f8f, x, 2, z, 3.8, 4, 3.8, Math.PI / 4)
    box(0xf1f6fc, x, 4.2, z, 4.3, 0.48, 4.3, Math.PI / 4)
    box(0x1359eb, x, 4.55, z, 3, 0.27, 3, Math.PI / 4)
  }
  const geo = mergeGeometries(pieces)
  pieces.forEach((g) => g.dispose())
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  scene.add(new T.Mesh(geo, material))
  return material
}
