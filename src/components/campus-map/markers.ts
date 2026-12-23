import { Vector3, type OrthographicCamera } from 'three'
import { aircraft, places, heights, type Point } from './model'
import { icon, matches, type UI } from './ui'

const key = ['ГАК', '3', '7', '1', '2', '5', '24А', '24Б', 'ДК', 'В', '4']
export function markers({ get, state }: UI, camera: OrthographicCamera) {
  const layer = get('.markers')
  const items = places.map((p) => {
    const button = document.createElement('button')
    button.dataset.id = p.id
    button.tabIndex = -1
    button.title = p.name
    button.setAttribute('aria-label', p.name)
    button.className = p.direction ? 'metro' : p.label ? 'number' : 'pin'
    if (p === aircraft) button.classList.add('aircraft')
    if (p.kind === 'Трамвай') button.classList.add('tram')
    if (p.direction) button.innerHTML = '<b>М</b> ' + p.name + ' <i>➜</i>'
    else if (p.label) button.textContent = p.label
    else {
      button.innerHTML = icon(p.kind)
      const span = document.createElement('span')
      span.textContent = p.name
      button.append(span)
    }
    layer.append(button)
    return { p, button }
  })
  const ends = ['А', 'Б'].map((letter) => {
    const el = document.createElement('b')
    el.textContent = letter
    layer.append(el)
    return el
  })
  const vec = new Vector3()
  return (width: number, height: number) => {
    function project([x, z]: Point, h = 0) {
      vec.set(x, h, z).project(camera)
      return [((1 + vec.x) * width) / 2, ((1 - vec.y) * height) / 2]
    }
    const taken: number[][] = []
    const small = width < 700
    function put(el: HTMLElement, x: number, y: number, w: number, h: number, force = false) {
      el.hidden = true
      if (x < w / 2 || y < h / 2 || x > width - w / 2 || y > height - h / 2) return
      const box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
      if (!force && taken.some(([a, b, c, d]) => box[0] < c && box[2] > a && box[1] < d && box[3] > b)) return
      taken.push(box)
      el.style.left = x + 'px'
      el.style.top = y + 'px'
      el.hidden = false
    }
    ends.forEach((el, i) => {
      const p = state.points.at(i ? -1 : 0)
      if (!p) {
        el.hidden = true
        return
      }
      const [x, y] = project(p, 2)
      put(el, x, y - 14, 30, 30, true)
    })
    function priority({ p }: (typeof items)[number]) {
      return p === state.selected
        ? 0
        : p === aircraft || p.direction
          ? 1
          : key.includes(p.label)
            ? 2 + key.indexOf(p.label)
            : 20
    }
    items.sort((a, b) => priority(a) - priority(b))
    for (const { p, button } of items) {
      const selected = p === state.selected
      const category = state.group !== 'Все'
      button.hidden = true
      const scale = camera.zoom
      if (!selected && (p.kind === 'Здания' || !matches(p, state.group))) continue
      if (
        state.points.length &&
        !selected &&
        state.edit < 0 &&
        (!key.includes(p.label) || state.ends.includes(p))
      )
        continue
      let [x, y] = project(p.p, heights.get(p.b) || 0)
      if (p === aircraft) {
        button.classList.toggle('full', selected)
        button.classList.toggle('chosen', selected)
        if (selected || scale < 1.4) put(button, x, y - scale * 17 - 19, selected ? 160 : 32, 32)
        continue
      }
      if (p.direction) {
        if (state.edit >= 0) continue
        const [u, v] = project(p.direction)
        const a = Math.atan2(v - y, u - x)
        button.querySelector('i')!.style.transform = 'rotate(' + a + 'rad)'
        const w = p.name === 'Сокол' ? 99 : 136
        if (x < 0 || y < 0 || x > width || y > height) continue
        x = Math.max(w / 2, Math.min(width - w / 2, x + Math.cos(a) * w * 0.59))
        y = Math.max(18, Math.min(height - 18, y + Math.sin(a) * 42))
        put(button, x, y, w, 34)
        continue
      }
      if (
        !selected &&
        !category &&
        scale < 1.25 &&
        !key.includes(p.label) &&
        (small ||
          !['way/50501727', 'way/68047486', 'node/752510416', 'node/6189885778', 'node/4378980852'].includes(
            p.id,
          ))
      )
        continue
      if (!selected && !category && scale < 2.1 && !p.label && p.kind === 'Переходы') continue
      button.classList.toggle('chosen', selected)
      if (p.label) {
        if (
          small &&
          scale < 0.6 &&
          !selected &&
          !category &&
          !['ГАК', '3', '7', '1', '24А', '5'].includes(p.label)
        )
          continue
        put(button, x, y, p.label.length * 9 + 8, 19)
      } else {
        const full = scale > 2.1 || selected
        button.classList.toggle('full', full)
        put(button, x, y - 10, full ? Math.min(190, 46 + p.name.length * 7) : 32, 32)
      }
    }
  }
}
