import * as T from 'three'
import { aircraft, places, type Place } from './model'
import { matches, type UI } from './ui'
import type { sceneFor } from './scene'

export function interactions(
  canvas: HTMLCanvasElement,
  { buildings, view, jet }: ReturnType<typeof sceneFor>,
  ui: UI,
  signal: AbortSignal,
) {
  const { state, get } = ui
  const tip = get('.tip')
  const ray = new T.Raycaster()
  const vec = new T.Vector2()
  const { controls, camera } = view
  let hover: Place | undefined, pending: PointerEvent | undefined, down: PointerEvent | undefined
  let timer = 0
  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    vec.set(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height)
    ray.setFromCamera(vec, camera)
    const hit = ray.intersectObjects([buildings.mesh, jet], false)[0]
    if (hit?.object === jet) return aircraft
    if (hit?.faceIndex == null) return
    const id = buildings.owners[hit.faceIndex]
    const items = places.filter((p) => p.b === id)
    return items.find((p) => matches(p, state.group)) || items[0]
  }
  function reset() {
    pending = undefined
    clearTimeout(timer)
    tip.hidden = true
    if (hover) {
      hover = undefined
      state.update()
    }
    canvas.style.cursor = 'grab'
  }
  controls.addEventListener('start', reset)
  controls.addEventListener('change', reset)
  canvas.addEventListener(
    'wheel',
    (e) => {
      const canZoom = state.active || Boolean(canvas.closest('.map.expanded')) || e.ctrlKey || e.metaKey
      if (!canZoom) e.stopImmediatePropagation()
    },
    { capture: true, signal },
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      down = e.isPrimary && e.button === 0 ? e : undefined
      reset()
      if (e.pointerType === 'touch' && !state.active) e.stopImmediatePropagation()
      else {
        canvas.dataset.pointerFocus = ''
        canvas.focus({ preventScroll: true })
      }
    },
    { capture: true, signal },
  )
  canvas.addEventListener('blur', () => delete canvas.dataset.pointerFocus, { signal })
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6) down = undefined
      if (!e.buttons && e.pointerType === 'mouse') {
        pending = e
        state.update()
      }
    },
    { signal },
  )
  canvas.addEventListener('pointerleave', reset, { signal })
  canvas.addEventListener(
    'pointercancel',
    () => {
      down = undefined
      reset()
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        down?.pointerId === e.pointerId &&
        Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) <= 6
      ) {
        const p = pick(e)
        if (p) ui.choose(p)
      }
      down = undefined
    },
    { signal },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      if (x || y) {
        controls.dispatchEvent({ type: 'start' })
        if (e.shiftKey) controls.pan(x * 40, y * 40)
        else {
          controls.rotateLeft((-x * Math.PI) / 12)
          controls.rotateUp(y * 0.12)
        }
      } else if (['+', '=', '-'].includes(e.key)) view.zoom(e.key === '-' ? 0.8 : 1.25)
      else return
      e.preventDefault()
      state.update()
    },
    { signal },
  )
  signal.addEventListener('abort', reset)
  return () => {
    if (pending) {
      const e = pending,
        p = pick(e)
      pending = undefined
      if (p !== hover) {
        reset()
        hover = p
        if (p) {
          canvas.style.cursor = 'pointer'
          timer = window.setTimeout(() => {
            tip.textContent = p.name + ' · ' + p.desc
            tip.hidden = false
            tip.style.left =
              Math.max(4, Math.min(e.offsetX + 14, canvas.clientWidth - tip.offsetWidth - 4)) + 'px'
            tip.style.top = Math.max(4, e.offsetY - tip.offsetHeight - 10) + 'px'
          }, 400)
        }
      }
    }
    const highlights = new Map<string, number>()
    if (state.group !== 'Все') for (const p of places) if (matches(p, state.group)) highlights.set(p.b, 0.42)
    if (hover) highlights.set(hover.b, 0.62)
    for (const p of [state.selected, ...state.ends]) if (p) highlights.set(p.b, 0.93)
    return highlights
  }
}
