import headerTemplate from '../../components/header.html?raw'
import footerTemplate from '../../components/footer.html?raw'

export function injectComponents() {
  document.querySelectorAll('[data-component="header"]').forEach((node) => {
    node.innerHTML = headerTemplate
  })

  document.querySelectorAll('[data-component="footer"]').forEach((node) => {
    node.innerHTML = footerTemplate
  })
}

export function initHeader() {
  const menuToggle = document.querySelector('[data-menu-toggle]')
  const nav = document.querySelector('[data-nav]')

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      nav.classList.toggle('is-open')
    })
  }
}

export function initSupportWidget() {
  const widget = document.querySelector('[data-support-widget]')
  const toggle = document.querySelector('[data-support-toggle]')
  const content = document.querySelector('[data-support-content]')

  if (!widget || !toggle || !content) return

  const setOpen = (nextOpen) => {
    toggle.setAttribute('aria-expanded', String(nextOpen))
    content.hidden = !nextOpen
    widget.classList.toggle('is-open', nextOpen)
    content.classList.toggle('is-open', nextOpen)
  }

  setOpen(false)

  const openWidget = () => setOpen(true)
  const closeWidget = () => setOpen(false)

  toggle.addEventListener('mouseenter', openWidget)

  toggle.addEventListener('focus', openWidget)
  content.addEventListener('focusin', openWidget)

  widget.addEventListener('mouseleave', () => {
    closeWidget()
  })

  document.addEventListener('pointermove', (event) => {
    if (!widget.classList.contains('is-open')) return
    if (widget.contains(event.target)) return
    closeWidget()
  })

  document.addEventListener('click', (event) => {
    if (!widget.classList.contains('is-open')) return
    if (widget.contains(event.target)) return
    closeWidget()
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeWidget()
    }
  })
}

export function initBackToTop() {
  const button = document.querySelector('[data-back-to-top]')

  if (!button) return

  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}

export function setPageActiveNav() {
  const page = document.body.dataset.page
  if (!page) return

  const pageLink = document.querySelector(`[data-page-link="${page}"]`)
  if (pageLink) {
    pageLink.classList.add('is-active')
  }
}
