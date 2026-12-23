import test from 'node:test'
import assert from 'node:assert/strict'
import { bindMapTheme, resolveMapTheme } from '../src/components/campus-map/theme.ts'

test('Map follows browser preference unless the site sets an explicit theme', () => {
  for (const value of [undefined, 'system', 'unknown']) {
    assert.equal(resolveMapTheme(value, true), 'dark')
    assert.equal(resolveMapTheme(value, false), 'light')
  }
  assert.equal(resolveMapTheme('light', true), 'light')
  assert.equal(resolveMapTheme('dark', false), 'dark')
})

test('Map updates live and releases theme listeners on disposal', (t) => {
  const media = new EventTarget()
  media.matches = false
  const site = { dataset: {} }
  let notify
  globalThis.window = { matchMedia: () => media }
  globalThis.document = { documentElement: site }
  globalThis.MutationObserver = class {
    constructor(cb) {
      notify = cb
    }
    observe() {}
    disconnect() {
      notify = undefined
    }
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.MutationObserver
  })
  const vars = new Map()
  const root = { dataset: {}, style: { setProperty: (k, v) => vars.set(k, v) } }
  const theme = bindMapTheme(root)
  const initial = theme.current
  let changes = 0
  theme.onChange = () => changes++
  assert.equal(root.dataset.mapTheme, 'light')
  media.matches = true
  media.dispatchEvent(new Event('change'))
  assert.equal(root.dataset.mapTheme, 'dark')
  assert.notEqual(theme.current, initial)
  assert.equal(vars.get('--map-route'), theme.current.route)
  site.dataset.theme = 'light'
  notify()
  assert.equal(theme.current, initial)
  delete site.dataset.theme
  notify()
  assert.equal(root.style.colorScheme, 'dark')
  assert.equal(changes, 3)
  theme.dispose()
  assert.equal(notify, undefined)
  media.matches = false
  media.dispatchEvent(new Event('change'))
  assert.equal(root.dataset.mapTheme, 'dark')
})
