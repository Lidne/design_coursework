import { bindMapTheme } from './components/campus-map/theme'

const menu = document.querySelector<HTMLButtonElement>('.menu')!
const siteNav = document.querySelector('nav')!

function setMenu(open: boolean) {
  siteNav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? 'Закрыть' : 'Меню'
}

menu.onclick = () => setMenu(!siteNav.classList.contains('open'))
siteNav.onclick = () => setMenu(false)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteNav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})

const dialog = document.querySelector('dialog')!
document.querySelectorAll<HTMLButtonElement>('[data-info]').forEach(card => {
  card.onclick = () => {
    dialog.querySelector('h2')!.textContent = card.textContent.trim()
    dialog.querySelector('p')!.textContent = card.dataset.info!
    dialog.showModal()
  }
})

const map = document.querySelector<HTMLElement>('#campus .map')!
const mapTheme = bindMapTheme(map)
let dispose: (() => void) | undefined
let disposed = false
const loader = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  loader.disconnect()
  performance.mark('campus-load')
  import('./components/campus-map').then(({ mount }) => {
    if (!disposed) dispose = mount(map, mapTheme)
  }).catch(() => {
    map.textContent = 'Не удалось загрузить карту. Обновите страницу.'
  })
}, { rootMargin: '100px' })
loader.observe(map)

function cleanup() {
  disposed = true
  loader.disconnect()
  mapTheme.dispose()
  dispose?.()
}
window.addEventListener('pagehide', event => {
  if (!event.persisted) cleanup()
})
if (import.meta.hot) import.meta.hot.dispose(cleanup)
