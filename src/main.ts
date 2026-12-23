import { bindMapTheme } from './components/campus-map/theme'

const menu = document.querySelector<HTMLButtonElement>('.menu')!
const siteNav = document.querySelector('#navigation')!
const navBackdrop = document.querySelector<HTMLDivElement>('.nav-backdrop')!

function setMenu(open: boolean) {
  siteNav.classList.toggle('open', open)
  navBackdrop.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? 'Закрыть' : 'Меню'
  document.body.style.overflow = open && innerWidth <= 1100 ? 'hidden' : ''
}

menu.onclick = () => setMenu(!siteNav.classList.contains('open'))
navBackdrop.onclick = () => {
  setMenu(false)
  menu.focus()
}
siteNav.addEventListener('click', event => {
  if (!(event.target instanceof Element) || !event.target.closest('a')) return
  if (menu.getAttribute('aria-expanded') === 'true') menu.focus({ preventScroll: true })
  setMenu(false)
})
window.addEventListener('resize', () => {
  if (innerWidth > 1100 && siteNav.classList.contains('open')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteNav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})

// Open the catalog when a FAQ link or a shared URL points to it.
const catalog = document.querySelector<HTMLDetailsElement>('#dorms')!
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let arriveTimer: number | null = null
let arrivedEl: HTMLElement | null = null

function markArrived(target: HTMLElement) {
  if (reduceMotion.matches || target.id === 'top' || target.id === 'content') return
  if (arrivedEl) arrivedEl.removeAttribute('data-arrived')
  if (arriveTimer !== null) window.clearTimeout(arriveTimer)
  void target.offsetWidth
  target.setAttribute('data-arrived', 'true')
  arrivedEl = target
  arriveTimer = window.setTimeout(() => {
    target.removeAttribute('data-arrived')
    arrivedEl = null
    arriveTimer = null
  }, 1150)
}

function showCatalogAtHash() {
  if (location.hash === '#dorms') catalog.open = true
}
window.addEventListener('hashchange', showCatalogAtHash)
showCatalogAtHash()

// Smooth animated scroll for all in-page anchor links.
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (!(event.target instanceof Element)) return
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link) return
  const href = link.getAttribute('href')
  if (!href || href.length < 2) return
  const target = document.getElementById(href.slice(1))
  if (!target) return

  event.preventDefault()
  const behavior: ScrollBehavior = reduceMotion.matches ? 'auto' : 'smooth'
  if (href === '#dorms') catalog.open = true
  if (location.hash !== href) history.pushState(null, '', href)

  requestAnimationFrame(() => {
    if (href === '#top') {
      window.scrollTo({ top: 0, behavior })
    } else {
      target.scrollIntoView({ behavior, block: 'start' })
      markArrived(target)
    }
  })
})

// Smooth disclosure fallback for engines without ::details-content + interpolate-size (e.g. Firefox, Safari).
const nativeDetailsAnim =
  typeof CSS !== 'undefined' &&
  CSS.supports('selector(::details-content)') &&
  CSS.supports('interpolate-size', 'allow-keywords')
if (!nativeDetailsAnim) {
  const ease = 'cubic-bezier(.4, 0, .2, 1)'
  document.querySelectorAll<HTMLDetailsElement>('details').forEach(detail => {
    const summary = detail.querySelector<HTMLElement>(':scope > summary')
    const panel = summary?.nextElementSibling as HTMLElement | null
    if (!summary || !panel) return
    let heightAnim: Animation | null = null
    let fadeAnim: Animation | null = null
    let closing = false

    const stopAnims = () => {
      heightAnim?.cancel()
      fadeAnim?.cancel()
      heightAnim = null
      fadeAnim = null
    }
    const getClosedHeight = () => {
      const cs = getComputedStyle(detail)
      return summary.getBoundingClientRect().height
        + (parseFloat(cs.borderTopWidth) || 0)
        + (parseFloat(cs.borderBottomWidth) || 0)
    }

    summary.addEventListener('click', event => {
      if (reduceMotion.matches) return
      event.preventDefault()
      const startH = detail.getBoundingClientRect().height
      const startOp = Number(getComputedStyle(panel).opacity)
      const wasClosing = closing
      stopAnims()

      if (detail.open && !wasClosing) {
        closing = true
        const endH = getClosedHeight()
        detail.style.overflow = 'hidden'
        heightAnim = detail.animate(
          [{ height: `${startH}px` }, { height: `${endH}px` }],
          { duration: detail.id === 'dorms' ? 320 : 260, easing: ease },
        )
        fadeAnim = panel.animate(
          [{ opacity: startOp }, { opacity: 0 }],
          { duration: 180, easing: ease, fill: 'forwards' },
        )
        heightAnim.onfinish = () => {
          detail.open = false
          closing = false
          detail.style.overflow = ''
          fadeAnim?.cancel()
          fadeAnim = null
          heightAnim = null
        }
      } else {
        closing = false
        const fromH = wasClosing ? startH : getClosedHeight()
        const fromOp = wasClosing ? startOp : 0
        if (!detail.open) detail.open = true
        detail.style.overflow = 'hidden'
        const endH = detail.getBoundingClientRect().height
        heightAnim = detail.animate(
          [{ height: `${fromH}px` }, { height: `${endH}px` }],
          { duration: detail.id === 'dorms' ? 380 : 300, easing: ease },
        )
        fadeAnim = panel.animate(
          [{ opacity: fromOp }, { opacity: 1 }],
          { duration: detail.id === 'dorms' ? 280 : 240, easing: ease },
        )
        heightAnim.onfinish = () => {
          detail.style.overflow = ''
          heightAnim = null
          fadeAnim = null
        }
      }
    })
  })
}

// Lazy-load the 3D campus map: inline on desktop, fullscreen launcher on mobile/touch.
const map = document.querySelector<HTMLElement>('#campus .map')!
const mapTheme = bindMapTheme(map)
const launcherMarkup = map.innerHTML
const mobileMap = matchMedia('(max-width: 740px), (pointer: coarse)')
let disposeMap: (() => void) | undefined
let mapDisposed = false
let mapLoading = false
let mapLoader: IntersectionObserver | undefined

function showLauncher() {
  map.classList.remove('expanded', 'active', 'mobile-fullscreen', 'has-card', 'routing', 'fallback')
  map.innerHTML = launcherMarkup
  const openBtn = map.querySelector<HTMLButtonElement>('.map-open')
  if (!openBtn) return
  openBtn.onclick = () => openMobileMap(openBtn)
}

function openMobileMap(openBtn: HTMLButtonElement) {
  if (mapLoading || disposeMap) return
  mapLoading = true
  openBtn.disabled = true
  openBtn.setAttribute('aria-busy', 'true')
  openBtn.textContent = 'Загружаем карту…'
  performance.mark('campus-load')
  import('./components/campus-map').then(({ mount }) => {
    mapLoading = false
    if (mapDisposed) return
    disposeMap = mount(map, mapTheme, {
      fullscreen: true,
      onCollapse: () => {
        disposeMap?.()
        disposeMap = undefined
        showLauncher()
        map.querySelector<HTMLButtonElement>('.map-open')?.focus({ preventScroll: true })
      },
    })
  }).catch(() => {
    mapLoading = false
    if (mapDisposed) return
    openBtn.disabled = false
    openBtn.removeAttribute('aria-busy')
    openBtn.textContent = 'Повторить загрузку'
  })
}

if (mobileMap.matches) {
  showLauncher()
} else {
  mapLoader = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    mapLoader?.disconnect()
    performance.mark('campus-load')
    import('./components/campus-map').then(({ mount }) => {
      if (!mapDisposed) disposeMap = mount(map, mapTheme)
    }).catch(() => {
      map.textContent = 'Не удалось загрузить карту. Обновите страницу.'
    })
  }, { rootMargin: '150px' })
  mapLoader.observe(map)
}

function cleanupMap() {
  mapDisposed = true
  mapLoader?.disconnect()
  mapTheme.dispose()
  disposeMap?.()
}
window.addEventListener('pagehide', event => {
  if (!event.persisted) cleanupMap()
})
if (import.meta.hot) import.meta.hot.dispose(cleanupMap)
