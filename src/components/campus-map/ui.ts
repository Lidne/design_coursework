import { data, places, byId, type Place, type Point } from './model'
import { router } from './routing'

const icons: Record<string, string> = {
  search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  route:
    'M6 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6m12 14a3 3 0 1 0 0-6 3 3 0 1 0 0 6M9 5h8a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h8',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  top: 'M2 12l10-7 10 7-10 7zM2 16l10 7 10-7',
  reset: 'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M12 1v5m0 12v5M1 12h5m12 0h5',
  close: 'M6 6l12 12M6 18 18 6',
  swap: 'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',
  Достопримечательности:
    'M12 2Q14 2 14 9L22 15V17L14 14V19L17 21V22L12 21L7 22V21L10 19V14L2 17V15L10 9Q10 2 12 2Z',
  Поесть: 'M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M6 3v2m5-2v2',
  Общежития: 'M3 20V5m18 15v-8a2 2 0 0 0-2-2h-7v6M3 16h18M7 13a2 2 0 1 1 0-4 2 2 0 1 1 0 4',
  Магазины: 'M4 8h16l1 13H3zM8 10V6a4 4 0 1 1 8 0v4',
  Транспорт: 'M5 18V5q0-3 7-3t7 3v13H5Zm2 0v3m10-3v3M5 11h14M8 15h1m6 0h1',
  Трамвай: 'M9 3h6m-3 0-2 3m2-3 2 3M6 19V8q0-2 6-2t6 2v11H6Zm2 0-1 3m9-3 1 3M6 12h12M9 16h1m4 0h1',
  Аптеки: 'M4 9h5V4h6v5h5v6h-5v5H9v-5H4z',
  Корпуса: 'M3 20h18M5 20V9h14v11M3 9l9-6 9 6M9 12v5m6-5v5',
}
export const icon = (id: string) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + (icons[id] || icons.reset) + '"/></svg>'
export const categories = ['Все', 'Корпуса', 'Общежития', 'Поесть', 'Магазины', 'Транспорт']
export function matches(p: Place, group: string) {
  return (
    group === 'Все' ||
    p.kind === group ||
    (group === 'Транспорт' && (!!p.direction || p.kind === 'Трамвай')) ||
    (group === 'Магазины' && ['Аптеки', 'Печать'].includes(p.kind)) ||
    (group === 'Корпуса' && ['Спорт', 'Библиотеки'].includes(p.kind))
  )
}
function escape(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}
const button = (id: string, title: string, svg = id) =>
  '<button type="button" data-action="' +
  id +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  icon(svg) +
  '</button>'
export interface MapUIOptions {
  fullscreen?: boolean
  onCollapse?: () => void
}
export function interfaceFor(root: HTMLElement, signal: AbortSignal, options: MapUIOptions = {}) {
  root.innerHTML = `
    <div class="viewport"><canvas tabindex="0" aria-label="Карта МАИ. Стрелки вращают, Shift и стрелки перемещают, плюс и минус меняют масштаб"></canvas>
      <div class="markers"></div><div class="tip" hidden></div></div>
    <div class="toolbar">
      <div class="find">${icon('search')}<input type="search" aria-label="Найти место" placeholder="Корпус или место" autocomplete="off">${button('route', 'Пеший маршрут')}</div>
      <div class="filters">${categories.map((c) => '<button data-filter="' + c + '">' + c + '</button>').join('')}</div>
      ${button('expand', 'Раскрыть карту')}
    </div>
    <div class="results" hidden></div>
    <div class="controls">${button('plus', 'Приблизить') + button('minus', 'Отдалить') + button('top', 'Вид сверху') + button('reset', 'Весь кампус')}</div>
    <div class="card" tabindex="-1" hidden aria-live="polite"></div>
    <button class="gestures" data-action="gestures">Управлять картой</button>
    <small class="hint">Вращайте мышью · Ctrl + колесо для масштаба</small>
    <a class="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`
  const get = (q: string) => root.querySelector<HTMLElement>(q)!
  const input = root.querySelector('input')!
  const results = get('.results'),
    card = get('.card')
  const edgeKey = (a: Point, b: Point) => [a.join(','), b.join(',')].sort().join('|')
  const restricted = new Set(data.passEdges.map(([a, b]) => edgeKey(data.nodes[a], data.nodes[b])))
  const publicWalk = router(data)
  const campusWalk = router({ nodes: data.nodes, edges: [...data.edges, ...data.passEdges] })
  const tunnel = new Set(data.tunnelNodes.map((i) => data.nodes[i]))
  const access = (p: Place) => (state.permit && p.passAccess ? p.passAccess : p.access)
  const gap = (p: Place) => (state.permit ? p.passGap : p.gap)
  const walk = (a: Place, b: Place) => (state.permit ? campusWalk : publicWalk)(access(a), access(b))
  const state = {
    permit: false,
    group: 'Все',
    selected: undefined as Place | undefined,
    ends: [undefined, undefined] as (Place | undefined)[],
    edit: -1,
    points: [] as Point[],
    active: false,
    update: () => {},
    frame: (_?: Point[], _top?: boolean) => {},
    zoom: (_: number) => {},
  }
  function filter(group: string) {
    state.group = group
    root
      .querySelectorAll<HTMLElement>('[data-filter]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === group)))
    state.update()
  }
  const placeholder = () => {
    input.placeholder =
      state.edit === 0 ? 'Точка А: откуда' : state.edit === 1 ? 'Точка Б: куда' : 'Корпус или место'
  }
  function hide() {
    results.hidden = true
    input.value = ''
    placeholder()
  }
  function search() {
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replaceAll('ё', 'е')
        .replace(/№|[.·]/g, '')
        .trim()
    const query = normalize(input.value)
    const other = state.ends[1 - state.edit]
    const available = (p: Place) => state.edit >= 0 && access(p).length > 0 && p.id !== other?.id
    const rank = (p: Place) => {
      if (!query) return 0
      if (normalize(p.label) === query || normalize(p.name) === query) return 3
      if (normalize(p.name).startsWith(query)) return 2
      if (normalize(p.name + ' ' + p.alias).includes(query)) return 1
      return 0
    }
    const items = places
      .filter((p) => {
        if (state.edit >= 0 && p.direction) return false
        const text = normalize([p.name, p.alias, p.kind, p.label, p.addr, p.desc].join(' '))
        return query ? query.split(/\s+/).every((w) => text.includes(w)) : matches(p, state.group)
      })
      .sort(
        (a, b) => rank(b) - rank(a) || (state.edit >= 0 ? Number(available(b)) - Number(available(a)) : 0),
      )
    results.innerHTML =
      items
        .map(
          (p) =>
            '<button data-id="' +
            p.id +
            '"><strong>' +
            escape(p.name) +
            '</strong><small>' +
            escape(
              (available(p) ? (gap(p) == null ? 'У входа · ' : 'На дорожке · ') : '') +
                p.kind +
                (p.addr ? ' · ' + p.addr : ''),
            ) +
            '</small></button>',
        )
        .join('') || '<p>Ничего не найдено</p>'
    results.hidden = false
    results.scrollTop = 0
  }
  function show(html: string) {
    card.scrollTop = 0
    card.hidden = !html
    card.innerHTML = html ? button('close', 'Закрыть') + html : ''
    root.classList.toggle('has-card', !!html)
    root.classList.toggle('routing', !!card.querySelector('.stops'))
    if (html) card.focus({ preventScroll: true })
    placeholder()
    state.update()
  }
  function focus() {
    if (state.selected?.direction) state.frame()
    else if (state.selected) {
      const selected = state.selected
      const building = data.buildings.find((b) => b.id === selected.id)
      state.frame(
        building && building.parts.length > 1
          ? building.parts.flatMap(([, rings]) => rings[0])
          : [selected.p],
      )
    } else if (state.points.length)
      state.frame([...state.points, ...state.ends.flatMap((p) => (p ? [p.p] : []))])
  }
  function route() {
    const [a, b] = state.ends
    state.selected = undefined
    const path = a && b ? walk(a, b) : null
    state.points = path?.length ? path.points : []
    const message =
      !a || !b
        ? 'Выберите место на карте или в поиске'
        : a.id === b.id
          ? 'Начало и конец совпадают'
          : !path
            ? 'Нет проверенного пути'
            : !path.length
              ? 'Общая точка подхода'
              : Math.round(path.length) + ' м · ≈ ' + Math.ceil(path.length / 75) + ' мин пешком'
    const notes = state.points.some((p) => tunnel.has(p))
      ? ['Через подземный переход под Волоколамским шоссе.']
      : []
    if (state.points.length) {
      const offsets = state.ends.flatMap((p, i) => {
        if (!p || gap(p) == null) return []
        const stop = p.b === 'campus/dorm-5' ? 'ворот' : 'дорожки'
        const d = gap(p)!
        return [
          (i ? 'Б' : 'А') +
            ': от ' +
            stop +
            ' до ' +
            (p.b ? 'здания' : 'точки') +
            ' ' +
            (d < 1 ? '<1' : d) +
            ' м',
        ]
      })
      if (offsets.length) notes.push(offsets.join(', ') + ' по прямой вне маршрута.')
      if (
        state.permit &&
        state.points.some((p, i) => i > 0 && restricted.has(edgeKey(state.points[i - 1], p)))
      )
        notes.push('Уточните доступ на КПП.')
    }
    show(`<strong>Пеший маршрут</strong>
      <div class="stops">${['Откуда', 'Куда'].map((s, i) => '<button data-action="edit' + i + '" aria-pressed="' + (state.edit === i) + '">' + (i ? 'Б' : 'А') + ' · ' + escape(state.ends[i]?.name || s) + '</button>').join('')}
      ${button('swap', 'Поменять местами')}</div>
      <label class="permit"><input type="checkbox" ${state.permit ? 'checked' : ''}> Есть пропуск МАИ</label>
      <p>${message}</p>${notes.length ? '<small>' + escape(notes.join(' ')) + '</small>' : ''}
      <div class="actions"><button data-action="clear">Сбросить</button>${state.points.length ? '<button data-action="focus">Показать путь</button>' : ''}</div>`)
    focus()
  }
  function choose(p: Place) {
    hide()
    if (p.direction && state.edit >= 0) return
    if (state.edit >= 0 && !p.direction) {
      state.ends[state.edit] = p
      state.edit = state.ends.findIndex((x) => !x)
      route()
      return
    }
    state.selected = p
    show(`<small>${escape(p.kind)}</small><strong>${escape(p.name)}</strong>
      <p>${escape(p.desc)}${p.addr ? '<br>' + escape(p.addr) : ''}</p>
      <div class="actions">${button('focus', 'Показать на карте', 'reset')}
      ${p.direction ? '' : '<button data-action="from">Отсюда</button><button data-action="to">Сюда</button>'}</div>`)
    focus()
  }
  function activate(on: boolean) {
    state.active = on
    root.classList.toggle('active', on)
    get('.gestures').textContent = on ? 'Завершить' : 'Управлять картой'
    get('.hint').textContent = on
      ? 'Свайп: вращать · 2 пальца: двигать и масштаб'
      : 'Вращайте мышью · Ctrl + колесо для масштаба'
  }
  function expand() {
    if (options.fullscreen && options.onCollapse) {
      options.onCollapse()
      return
    }
    const on = root.classList.toggle('expanded')
    const b = get('[data-action=expand]')
    b.title = on ? 'Свернуть карту' : 'Раскрыть карту'
    b.setAttribute('aria-label', b.title)
    b.innerHTML = icon(on ? 'close' : 'expand')
    activate(on)
  }
  const actions: Record<string, () => void> = {
    expand,
    gestures: () => activate(!state.active),
    reset: () => state.frame(),
    top: () => state.frame(undefined, true),
    plus: () => state.zoom(1.35),
    minus: () => state.zoom(1 / 1.35),
    focus,
    route: () => {
      state.edit = state.ends.findIndex((x) => !x)
      route()
    },
    swap: () => {
      state.ends.reverse()
      state.edit = state.ends.findIndex((x) => !x)
      route()
    },
    clear: () => {
      state.ends = [undefined, undefined]
      state.points = []
      actions.close()
    },
    close: () => {
      state.selected = undefined
      state.edit = -1
      show('')
      get('[data-action=route]').focus({ preventScroll: true })
    },
  }
  for (const [i, key] of ['from', 'to'].entries()) {
    actions[key] = () => {
      state.ends[i] = state.selected
      actions.route()
      if (state.edit >= 0) state.frame()
    }
    actions['edit' + i] = () => {
      state.edit = i
      route()
      input.focus()
      search()
    }
  }
  card.addEventListener(
    'change',
    (e) => {
      if (e.target instanceof HTMLInputElement) {
        state.permit = e.target.checked
        route()
      }
    },
    { signal },
  )
  input.onfocus = input.oninput = input.onclick = search
  root.addEventListener(
    'click',
    (e) => {
      const el = e.target as HTMLElement
      if (el === input) return
      const b = el.closest('button')
      hide()
      if (!b) return
      if (b.dataset.id) choose(byId.get(b.dataset.id)!)
      if (b.dataset.filter) filter(b.dataset.filter)
      if (b.dataset.action) actions[b.dataset.action]()
    },
    { signal },
  )
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Tab' && root.classList.contains('expanded')) {
        const controls = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]),input,canvas,a'),
        ).filter((el) => el.offsetWidth)
        const first = controls[0],
          last = controls.at(-1)!
        if (e.shiftKey && e.target === first) {
          e.preventDefault()
          last.focus()
        }
        if (!e.shiftKey && e.target === last) {
          e.preventDefault()
          first.focus()
        }
      }
      if (e.key === 'Escape') {
        if (!results.hidden) hide()
        else if (!card.hidden) actions.close()
        else if (root.classList.contains('expanded')) expand()
        else activate(false)
      }
      if (!results.hidden) {
        const buttons = Array.from(results.querySelectorAll('button'))
        if (e.key === 'Enter' && e.target === input) buttons[0]?.click()
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          const next = buttons.indexOf(e.target as HTMLButtonElement) + (e.key === 'ArrowDown' ? 1 : -1)
          ;(buttons[next] || input).focus()
        }
      }
    },
    { signal },
  )
  root.addEventListener(
    'focusout',
    (e) => {
      if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) hide()
    },
    { signal },
  )
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!results.hidden && !root.contains(e.target as Node)) hide()
    },
    { signal },
  )
  filter('Все')
  if (options.fullscreen) {
    root.classList.add('expanded', 'mobile-fullscreen')
    const b = get('[data-action=expand]')
    b.title = 'Закрыть карту'
    b.setAttribute('aria-label', b.title)
    b.innerHTML = icon('close')
    activate(true)
  }
  return { state, get, choose }
}
export type UI = ReturnType<typeof interfaceFor>
