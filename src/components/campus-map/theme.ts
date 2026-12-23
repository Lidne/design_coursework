/**
 * Здесь собраны обе палитры карты и логика выбора темы.
 * Для синхронизации с сайтом задайте data-theme на <html>.
 * Карта отреагирует на изменение атрибута без перезагрузки.
 *
 * @example
 * document.documentElement.dataset.theme = 'dark'   // Тёмная тема
 * document.documentElement.dataset.theme = 'light'  // Светлая тема
 * document.documentElement.dataset.theme = 'system' // Следовать настройкам браузера
 *
 * При отсутствии атрибута или любом значении, кроме 'dark' и 'light',
 * карта автоматически отслеживает prefers-color-scheme.
 */
export function resolveMapTheme(site: string | undefined, prefersDark: boolean) {
  return site === 'light' || site === 'dark' ? site : prefersDark ? 'dark' : 'light'
}

const light = {
  ui: {
    sky: '#f6f5fc',
    horizon: '#e9e7f5',
    panel: '#ffffff',
    ink: '#111111',
    muted: '#4d4a5d',
    description: '#4d4a5d',
    line: '#dcd9e8',
    soft: '#eeecfc',
    field: '#f4f3fa',
    accent: '#3d19d9',
    primary: '#4d24ff',
    focus: '#4d24ff',
    metro: '#00845e',
    tram: '#0b74b8',
    shadow: '0 4px 18px #1d154514, 0 0 0 1px #dcd9e8',
    pin: '0 2px 8px #1d154524, 0 0 0 1px #dcd9e8',
  },
  ground: {
    base: '#d3dfea',
    shade: '#39558480',
    surface: '#f5f6f5',
    grass: '#cbe4d2',
    grove: '#a2cdb13b',
    square: '#e1e7ed',
    lawn: '#bddcc4',
    sidewalk: '#ffffff',
    road: '#bcc8d7',
    drive: '#d9dfe6',
    stripe: '#ffffffcb',
    path: '#ffffff',
    crossing: '#afbccc',
    bridge: '#455d803f',
    tunnel: '#527198',
    tramBed: '#d2dae4',
    tramTie: '#7d8fa6',
    tramRail: '#2e4159',
    tramPlatform: '#0b74b8',
    busPlatform: '#6b3cff',
    cast: '#21395a55',
    footprint: '#a7b6c7',
    treeShade: '#46685840',
  },
  walls: ['#c6d1df', '#7a94ae', '#293553'],
  roofs: ['#e0e7ef', '#a1b9ca', '#445477'],
  windows: ['#dce5ed', '#b2ceda', '#657fa2'],
  edge: '#f6f5ff',
  selected: '#4d24ff',
  route: '#4d24ff',
  casing: '#ffffff',
  sun: '#fff7ee',
  skyLight: '#f6f5fc',
  bounce: '#dcd9f5',
  decor: '#ffffff',
  structures: '#ffffff',
}

export type MapPalette = typeof light

const dark: MapPalette = {
  ui: {
    sky: '#181a28',
    horizon: '#0d0e17',
    panel: '#1d1c27',
    ink: '#f6f5fa',
    muted: '#c2bdd1',
    description: '#cfcadd',
    line: '#3a384c',
    soft: '#2d2945',
    field: '#15141e',
    accent: '#c2b9ff',
    primary: '#4d24ff',
    focus: '#c2b9ff',
    metro: '#64e6b8',
    tram: '#6ec4ff',
    shadow: '0 6px 22px #05040b80, 0 0 0 1px #4c486655',
    pin: '0 3px 12px #05040baa, 0 0 0 1px #5e597a',
  },
  ground: {
    base: '#354961',
    shade: '#020815cf',
    surface: '#304258',
    grass: '#244b4e',
    grove: '#33746d50',
    square: '#445971',
    lawn: '#326460',
    sidewalk: '#5c728a',
    road: '#1b2a3d',
    drive: '#25364b',
    stripe: '#95acc4ad',
    path: '#819bb7',
    crossing: '#1c2c40',
    bridge: '#09172c90',
    tunnel: '#8ec5fe',
    tramBed: '#203247',
    tramTie: '#536e8c',
    tramRail: '#b4d6f8',
    tramPlatform: '#6ec4ff',
    busPlatform: '#b69cff',
    cast: '#020917bf',
    footprint: '#15243b',
    treeShade: '#07172c90',
  },
  walls: ['#415470', '#566e91', '#355382'],
  roofs: ['#5a708c', '#7996b4', '#648cc4'],
  windows: ['#69839c', '#b4b4a1', '#ffda94'],
  edge: '#c8c3ff',
  selected: '#7b61ff',
  route: '#c4f06b',
  casing: '#141226',
  sun: '#e5efff',
  skyLight: '#d6e4ff',
  bounce: '#a0b6dd',
  decor: '#9dcbd3',
  structures: '#819bb9',
}

export function bindMapTheme(root: HTMLElement) {
  const browser = window.matchMedia('(prefers-color-scheme: dark)')
  const site = document.documentElement
  const observer = new MutationObserver(sync)
  const binding = {
    current: light,
    onChange: () => {},
    dispose() {
      observer.disconnect()
      browser.removeEventListener('change', sync)
      binding.onChange = () => {}
    },
  }
  function sync() {
    const mode = resolveMapTheme(site.dataset.theme, browser.matches)
    const palette = mode === 'dark' ? dark : light
    if (root.dataset.mapTheme === mode && binding.current === palette) return
    root.dataset.mapTheme = mode
    root.style.colorScheme = mode
    for (const [key, value] of Object.entries(palette.ui)) root.style.setProperty('--map-' + key, value)
    palette.roofs.forEach((color, i) => root.style.setProperty('--map-roof-' + i, color))
    root.style.setProperty('--map-route', palette.route)
    binding.current = palette
    binding.onChange()
  }
  sync()
  observer.observe(site, { attributes: true, attributeFilter: ['data-theme'] })
  browser.addEventListener('change', sync)
  return binding
}
export type MapTheme = ReturnType<typeof bindMapTheme>
