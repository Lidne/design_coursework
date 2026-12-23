import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { aircraft, data, reduced, type Point } from './model'

export function createCamera(canvas: HTMLCanvasElement, invalidate: () => void) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.15
  controls.screenSpacePanning = false
  controls.maxPolarAngle = 1.22
  controls.minPolarAngle = 0.001
  controls.addEventListener('change', invalidate)
  const target = controls.target
  let width = 1,
    height = 1,
    flight: ((now: number) => void) | undefined
  controls.addEventListener('start', () => (flight = undefined))
  let overview = true,
    lastFrame: Point[] = data.border,
    fromTop = false
  const angle = 0.65,
    tilt = 0.965
  function frame(points: Point[] = data.border, top = false, instant = false) {
    lastFrame = points
    fromTop = top
    overview = points === data.border
    const a = top ? 0 : overview ? angle : controls.getAzimuthalAngle()
    const b = top ? 0.001 : overview ? tilt : Math.min(0.68, controls.getPolarAngle())
    const c = Math.cos(a),
      s = Math.sin(a),
      cos = Math.cos(b)
    const bounds = new T.Box2()
    for (const [x, z] of points) bounds.expandByPoint(new T.Vector2(c * x - s * z, s * x + c * z))
    const center = bounds.getCenter(new T.Vector2()),
      size = bounds.getSize(new T.Vector2())
    const margin = overview ? 82 : points.length === 1 ? (points[0] === aircraft.p ? 68 : 210) : 95
    const zoom = Math.min(
      (width * (overview ? 0.88 : 0.83)) / (size.x + margin),
      (height * (overview ? 0.8 : 0.88)) / (size.y * cos + margin),
      controls.maxZoom,
    )
    const dest = new T.Vector3(c * center.x + s * center.y, 0, c * center.y - s * center.x)
    const origin = target.clone(),
      start = performance.now(),
      initial = camera.zoom
    const phi = controls.getPolarAngle(),
      theta = controls.getAzimuthalAngle()
    const delta = Math.atan2(Math.sin(a - theta), Math.cos(a - theta))
    flight = (now) => {
      const t = instant || reduced.matches ? 1 : T.MathUtils.smootherstep(now - start, 0, 540)
      camera.zoom = T.MathUtils.lerp(initial, zoom, t)
      camera.updateProjectionMatrix()
      target.lerpVectors(origin, dest, t)
      camera.position.setFromSphericalCoords(1600, T.MathUtils.lerp(phi, b, t), theta + delta * t).add(target)
      if (t === 1) flight = undefined
    }
    invalidate()
  }
  function resize(w: number, h: number, right = 0, bottom = 0, left = 0) {
    width = w - right - left
    height = h - bottom
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.setViewOffset(w, h, (right - left) / 2, bottom / 2 - 22, w, h)
    controls.minZoom = Math.min(width / 1200, height / 1050)
    controls.maxZoom = Math.min(w, h) / 65
    camera.updateProjectionMatrix()
    frame(lastFrame, fromTop, true)
    invalidate()
  }
  function tick(time: number) {
    flight?.(time)
    controls.update()
    const closest = new T.Vector3()
    let best = Infinity
    const focus = new T.Vector3(target.x, 0, target.z)
    let within = false
    const side = new T.Line3(),
      p = new T.Vector3()
    data.border.forEach(([x, z], i) => {
      const [u, v] = data.border[(i + 1) % data.border.length]
      if (z > focus.z !== v > focus.z && focus.x < ((u - x) * (focus.z - z)) / (v - z) + x) within = !within
      side.start.set(x, 0, z)
      side.end.set(u, 0, v)
      side.closestPointToPoint(focus, true, p)
      if (p.distanceTo(focus) < best) {
        best = p.distanceTo(focus)
        closest.copy(p)
      }
    })
    // Clamp only when outside the outline, including its concave street corner.
    if (!within && best > 0) {
      camera.position.sub(target).add(closest)
      target.copy(closest)
      controls.update()
    }
    camera.updateMatrixWorld()
    return !!flight
  }
  function zoom(k: number) {
    flight = undefined
    camera.zoom = T.MathUtils.clamp(camera.zoom * k, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    invalidate()
  }
  return { camera, controls, resize, tick, frame, zoom }
}
