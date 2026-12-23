import * as T from 'three'
import type { MapPalette } from './theme'
import { createAircraft } from './aircraft'
import { island } from './island'
import { architecture } from './buildings'
import { environment } from './environment'
import { createCamera } from './camera'

export function sceneFor(canvas: HTMLCanvasElement, invalidate: () => void, palette: MapPalette) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2))
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(undefined, 2.05)
  sun.position.set(500, 800, -420)
  const fill = new T.HemisphereLight(undefined, undefined, 1.92)
  scene.add(fill, sun)
  const paintIsland = island(scene)
  const buildings = architecture(scene)
  const decor = environment(scene)
  const jet = createAircraft()
  scene.add(jet)
  function applyTheme(next: MapPalette) {
    sun.color.set(next.sun)
    fill.color.set(next.skyLight)
    fill.groundColor.set(next.bounce)
    decor.color.set(next.decor)
    buildings.applyTheme(next)
    paintIsland(next)
  }
  applyTheme(palette)
  const view = createCamera(canvas, invalidate)
  return { renderer, scene, view, buildings, jet, applyTheme }
}
