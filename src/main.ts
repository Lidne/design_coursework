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
