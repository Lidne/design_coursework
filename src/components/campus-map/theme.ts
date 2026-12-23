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
    sky: '#f7fbff',
    horizon: '#e2edfc',
    panel: '#ffffff',
    ink: '#101c37',
    muted: '#506282',
    description: '#475675',
    line: '#dfe6f1',
    soft: '#edf4ff',
    field: '#f0f5fc',
    accent: '#1359eb',
    primary: '#1359eb',
    focus: '#3376ff',
    metro: '#00845e',
    shadow: '0 5px 22px #27488416, 0 1px 3px #27488409',
    pin: '0 3px 10px #19376430',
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
    cast: '#21395a55',
    footprint: '#a7b6c7',
    treeShade: '#46685840',
  },
  walls: ['#c6d1df', '#7a94ae', '#293553'],
  roofs: ['#e0e7ef', '#a1b9ca', '#445477'],
  windows: ['#dce5ed', '#b2ceda', '#657fa2'],
  edge: '#f6fbff',
  selected: '#1259ed',
  route: '#1359eb',
  casing: '#ffffff',
  sun: '#fff7ee',
  skyLight: '#f7fbff',
  bounce: '#d5def7',
  decor: '#ffffff',
  structures: '#ffffff',
}

export type MapPalette = typeof light

const dark: MapPalette = {
  ui: {
    sky: '#1b304d',
    horizon: '#0b1425',
    panel: '#1d2d46',
    ink: '#eff6ff',
    muted: '#b4c7e1',
    description: '#ccdbef',
    line: '#3c506b',
    soft: '#304969',
    field: '#14233a',
    accent: '#91c5ff',
    primary: '#205ecd',
    focus: '#9fdcff',
    metro: '#64e6b8',
    shadow: '0 6px 24px #02091966, inset 0 0 0 1px #b8d6ff16',
    pin: '0 3px 12px #030a19aa, 0 0 0 1px #6587b5',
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
    cast: '#020917bf',
    footprint: '#15243b',
    treeShade: '#07172c90',
  },
  walls: ['#415470', '#566e91', '#355382'],
  roofs: ['#5a708c', '#7996b4', '#648cc4'],
  windows: ['#69839c', '#b4b4a1', '#ffda94'],
  edge: '#b8dfff',
  selected: '#158ffe',
  route: '#58e1ff',
  casing: '#062549',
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
