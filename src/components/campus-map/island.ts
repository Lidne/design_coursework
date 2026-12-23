import * as T from 'three'
import type { MapPalette } from './theme'
import { stairOpenings, infrastructure } from './infrastructure'
import { data, type Point } from './model'

function texture(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function paint(map: T.CanvasTexture, colors: MapPalette['ground'], shadow: boolean) {
  const canvas: HTMLCanvasElement = map.image
  const size = canvas.width
  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.clearRect(0, 0, size, size)
  const scale = size / 1152
  ctx.scale(scale, scale)
  ctx.translate(502, 224)
  ctx.lineJoin = ctx.lineCap = 'round'
  function trace(path: Point[]) {
    path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  }
  function fill(rings: Point[][], color: string) {
    ctx.beginPath()
    for (const ring of rings) {
      trace(ring)
      ctx.closePath()
    }
    ctx.fillStyle = color
    ctx.fill('evenodd')
  }
  if (shadow) {
    ctx.filter = 'blur(14px)'
    fill([data.border], colors.shade)
  } else {
    ctx.fillStyle = colors.surface
    ctx.fillRect(-502, -224, 1152, 1152)
    for (const rings of data.grass) fill(rings, colors.grass)
    for (const [x, z, h] of data.trees) {
      ctx.fillStyle = colors.grove
      ctx.beginPath()
      ctx.arc(x, z, h * 0.66, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = colors.square
    ctx.fillRect(-47, 32, 108, 97)
    for (const [x, z] of [
      [-33, 41],
      [24, 41],
      [-33, 92],
      [24, 92],
    ]) {
      ctx.fillStyle = colors.lawn
      ctx.fillRect(x, z, 25, 26)
    }
    function stroke(path: Point[], w: number, c: string) {
      ctx.strokeStyle = c
      ctx.lineWidth = w
      ctx.beginPath()
      trace(path)
      ctx.stroke()
    }
    for (const [w, l] of data.roads) stroke(l, w + 3, colors.sidewalk)
    for (const [w, l] of data.roads) stroke(l, w, w > 6 ? colors.road : colors.drive)
    ctx.setLineDash([6, 6])
    for (const [w, l] of data.roads) if (w >= 7) stroke(l, 0.7, colors.stripe)
    ctx.setLineDash([])
    for (const [w, l] of data.paths) stroke(l, w, colors.path)
    // Tram track beds, sleepers, twin steel rails, and stop platforms from OSM.
    ctx.lineCap = 'butt'
    for (const track of data.trams) stroke(track, 2.3, colors.tramBed)
    ctx.setLineDash([0.55, 1.55])
    for (const track of data.trams) stroke(track, 2.45, colors.tramTie)
    ctx.setLineDash([])
    for (const offset of [-0.72, 0.72]) {
      for (const track of data.trams) {
        ctx.beginPath()
        for (let i = 1; i < track.length; i++) {
          const [x1, y1] = track[i - 1],
            [x2, y2] = track[i]
          const len = Math.hypot(x2 - x1, y2 - y1)
          if (len < 1e-4) continue
          const nx = (-(y2 - y1) / len) * offset,
            ny = ((x2 - x1) / len) * offset
          ctx.moveTo(x1 + nx, y1 + ny)
          ctx.lineTo(x2 + nx, y2 + ny)
        }
        ctx.strokeStyle = colors.tramRail
        ctx.lineWidth = 0.48
        ctx.stroke()
      }
    }
    for (const plat of data.tramPlatforms) stroke(plat, 2.4, colors.tramPlatform)
    for (const plat of data.busPlatforms) stroke(plat, 2.6, colors.busPlatform)
    ctx.lineCap = 'round'
    for (const [x, z, w, a] of data.crossings) {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(a)
      ctx.fillStyle = colors.crossing
      ctx.fillRect(-2, -w / 2, 4, w)
      ctx.fillStyle = colors.stripe
      for (let i = -w / 2; i < w / 2; i += 1.6) ctx.fillRect(-2, i, 4, 0.85)
      ctx.restore()
    }
    ctx.lineCap = 'butt'
    stroke(
      [
        [-329, -76],
        [-294, -76],
      ],
      32,
      colors.bridge,
    )
    ctx.lineCap = 'round'
    ctx.setLineDash([2.7, 2.4])
    stroke(data.subway, 1.65, colors.tunnel)
    ctx.setLineDash([])
    // Bake soft shadows in the same metric space as the buildings.
    ctx.shadowColor = colors.cast
    ctx.shadowBlur = 6 * scale
    for (const b of data.buildings)
      for (const [h, rings] of b.parts) {
        ctx.shadowOffsetX = -h * 0.33 * scale
        ctx.shadowOffsetY = h * 0.34 * scale
        fill(rings, colors.footprint)
      }
    ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0
    ctx.fillStyle = colors.treeShade
    for (const [x, z, h] of data.trees) {
      ctx.beginPath()
      ctx.ellipse(x - h * 0.18, z + h * 0.18, h * 0.4, h * 0.31, -0.7, 0, 7)
      ctx.fill()
    }
  }
  ctx.restore()
  map.needsUpdate = true
}
export function island(scene: T.Scene) {
  const shape = new T.Shape(data.border.map(([x, z]) => new T.Vector2(x, -z)))
  const base = new T.ExtrudeGeometry(shape, { depth: 29, bevelThickness: 3, bevelSize: 3, bevelSegments: 4 })
  base.rotateX(-Math.PI / 2).translate(0, -32.1, 0)
  const sides = new T.MeshLambertMaterial()
  scene.add(new T.Mesh(base, sides))
  // The textured ground replaces the cap. Keep the sides, bevel and underside.
  const cap = base.groups[0]
  const bottomCount = cap.count / 2
  const firstIsTop = base.attributes.normal.getY(cap.start) > 0
  const index = Array.from({ length: base.attributes.position.count }, (_, i) => i)
  index.splice(firstIsTop ? 0 : bottomCount, bottomCount)
  base.setIndex(index)
  base.clearGroups()
  shape.holes.push(...stairOpenings())
  const structures = infrastructure(scene)
  const top = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const { position, uv } = top.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, (position.getX(i) + 502) / 1152, 1 - (position.getZ(i) + 224) / 1152)
  const surface = texture(2048),
    shade = texture(512)
  scene.add(new T.Mesh(top, new T.MeshBasicMaterial({ map: surface })))
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1152, 1152),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(74, -54, 352)
  scene.add(shadow)
  return (palette: MapPalette) => {
    sides.color.set(palette.ground.base)
    structures.color.set(palette.structures)
    paint(surface, palette.ground, false)
    paint(shade, palette.ground, true)
  }
}
