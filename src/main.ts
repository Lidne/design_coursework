const menu = document.querySelector<HTMLButtonElement>('.menu')!
const siteNav = document.querySelector('#navigation')!

function setMenu(open: boolean) {
  siteNav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? 'Закрыть' : 'Меню'
}

menu.onclick = () => setMenu(!siteNav.classList.contains('open'))
siteNav.addEventListener('click', event => {
  if (!(event.target instanceof Element) || !event.target.closest('a')) return
  if (menu.getAttribute('aria-expanded') === 'true') menu.focus({ preventScroll: true })
  setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteNav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})

// Open the catalog when a FAQ link or a shared URL points to it.
const catalog = document.querySelector<HTMLDetailsElement>('#dorms')!
function showCatalogAtHash() {
  if (location.hash === '#dorms') catalog.open = true
}
document.querySelector<HTMLAnchorElement>('a[href="#dorms"]')!.addEventListener('click', () => { catalog.open = true })
window.addEventListener('hashchange', showCatalogAtHash)
showCatalogAtHash()
