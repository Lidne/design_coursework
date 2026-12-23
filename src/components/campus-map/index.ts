import * as T from 'three'
import type { MapTheme } from './theme'
import { aircraft, data, reduced } from './model'
import { sceneFor } from './scene'
import { interfaceFor, type MapUIOptions } from './ui'
import { interactions } from './interaction'
import { markers } from './markers'
import { routeLayer } from './route-render'
import './map.css'

export function mount(root: HTMLElement, theme: MapTheme, options: MapUIOptions = {}) {
  const abort = new AbortController()
  const { signal } = abort
  const ui = interfaceFor(root, signal, options)
  const { state, get } = ui
  const canvas = root.querySelector('canvas')!
  const viewport = get('.viewport')
  let frame = 0,
    visible = false,
    last = 0
  const cleanups: (() => void)[] = []
  function stop() {
    theme.onChange = () => {}
    visible = false
    cancelAnimationFrame(frame)
    for (const fn of cleanups.splice(0)) fn()
  }
  function fallback() {
    stop()
    root.classList.add('fallback')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '-400 -110 950 920')
    svg.innerHTML =
      data.buildings
        .map((b) =>
          b.parts
            .map(
              ([, rings]) =>
                '<path data-building="' +
                b.id +
                '" fill-rule="evenodd" fill="' +
                `var(--map-roof-${b.tier})` +
                '" d="' +
                rings.map((r) => 'M' + r.join('L') + 'Z').join('') +
                '"/>',
            )
            .join(''),
        )
        .join('') +
      data.trams
        .map(
          (l) =>
            '<path fill="none" stroke="var(--map-tram)" stroke-opacity="0.55" stroke-width="2" d="M' +
            l.join('L') +
            '"/>',
        )
        .join('') +
      `<path transform="translate(${aircraft.p.join(' ')})" fill="var(--map-accent)" stroke="var(--map-panel)" stroke-width="2" d="M0 -19L4 -5L16 5V9L3 6L2 12L8 16V18L0 16L-8 18V16L-2 12L-3 6L-16 9V5L-4 -5Z"/>` +
      '<polyline stroke="var(--map-route)" stroke-width="6"/>'
    viewport.replaceChildren(svg)
    state.frame = state.zoom = () => {}
    state.update = () => {
      svg.querySelector('polyline')!.setAttribute('points', state.points.join(' '))
      const ids = new Set([state.selected, ...state.ends].map((p) => p?.b))
      svg.querySelectorAll<SVGPathElement>('path[data-building]').forEach((el) => {
        el.style.fill = ids.has(el.dataset.building) ? 'var(--map-primary)' : ''
      })
    }
    state.update()
  }
  try {
    function invalidate() {
      if (visible && !frame) frame = requestAnimationFrame(render)
    }
    let palette = theme.current
    const sceneState = sceneFor(canvas, invalidate, palette)
    theme.onChange = invalidate
    const { renderer, scene, view, buildings } = sceneState
    const route = routeLayer(scene, palette)
    const position = markers(ui, view.camera)
    const highlights = interactions(canvas, sceneState, ui, signal)
    state.update = invalidate
    state.frame = view.frame
    state.zoom = view.zoom
    let width = 0,
      height = 0,
      reserved = 0,
      sidebar = 0,
      first = true
    const resize = new ResizeObserver(() => {
      const w = viewport.clientWidth,
        h = viewport.clientHeight
      if (!w || !h) return

      const mobile = matchMedia('(pointer:coarse),(max-width:740px)').matches
      const reserve = mobile ? get('.card').offsetHeight : 0
      const left = !mobile && !get('.card').hidden ? get('.card').offsetWidth + 18 : 0
      if (width === w && height === h && reserved === reserve && sidebar === left) return
      sidebar = left
      width = w
      height = h
      reserved = reserve
      renderer.setSize(width, height, false)
      view.resize(width, height, reserve ? 46 : left ? 65 : 0, reserve, left)
    })
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) invalidate()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    function render(now: number) {
      frame = 0
      if (!visible || !width || !height) return
      try {
        if (palette !== theme.current) {
          palette = theme.current
          sceneState.applyTheme(palette)
          route.applyTheme(palette)
        }
        const moving = view.tick(now)
        const fading = buildings.highlight(
          highlights(),
          reduced.matches ? 1 : Math.min(0.3, Math.max(0.01, (now - last) / 155)),
        )
        const drawing = route.draw(state.points, now, view.camera.zoom)
        last = now
        renderer.render(scene, view.camera)
        if (first) {
          first = false
          if (performance.getEntriesByName('campus-load').length)
            performance.measure('campus-ready', 'campus-load')
          canvas.dataset.triangles = String(renderer.info.render.triangles)
          canvas.dataset.calls = String(renderer.info.render.calls)
        }
        position(width, height)
        if (moving || fading || drawing) invalidate()
      } catch (error) {
        console.error(error)
        fallback()
      }
    }
    resize.observe(viewport)
    resize.observe(get('.card'))
    observer.observe(root)
    canvas.addEventListener('webglcontextlost', fallback, { once: true, signal })
    cleanups.push(() => {
      resize.disconnect()
      observer.disconnect()
      view.controls.dispose()
      route.clear()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Line) {
          obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
          if (obj instanceof T.InstancedMesh) obj.dispose()
        }
      })
      renderer.dispose()
    })
  } catch (error) {
    console.error(error)
    fallback()
  }
  return () => {
    stop()
    abort.abort()
    root.replaceChildren()
  }
}
