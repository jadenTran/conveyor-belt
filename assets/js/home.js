const homeNavItems = [
  { key: 'trang-chu', selector: '[data-page-link="home"]' },
  { key: 'san-pham', selector: '[data-section-link="san-pham"]' },
  { key: 'nganh', selector: '[data-section-link="nganh"]' },
  { key: 'du-an', selector: '[data-section-link="du-an"]' },
  { key: 'blog', selector: '[data-section-link="blog"]' },
  { key: 'bao-gia', selector: '[data-section-link="bao-gia"]' },
]

function initSectionSpy() {
  const handleScroll = () => {
    const scrollPosition = window.scrollY + 180
    let currentSection = 'trang-chu'

    for (const item of homeNavItems) {
      const section = document.getElementById(item.key)
      if (!section) continue
      if (scrollPosition >= section.offsetTop) {
        currentSection = item.key
      }
    }

    homeNavItems.forEach((item) => {
      const link = document.querySelector(item.selector)
      if (!link) return
      link.classList.toggle('is-active', item.key === currentSection)
    })
  }

  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
}

function initCarousel() {
  const slides = Array.from(document.querySelectorAll('.carousel-slide'))
  const dots = Array.from(document.querySelectorAll('.carousel-dot'))
  const prev = document.querySelector('[data-carousel-prev]')
  const next = document.querySelector('[data-carousel-next]')
  const track = document.querySelector('.carousel-track')

  if (!slides.length || !dots.length || !track) return

  let currentSlide = 0

  const renderSlide = (index) => {
    currentSlide = index
    track.style.transform = `translateX(-${currentSlide * 100}%)`
    slides.forEach((slide, slideIndex) => slide.classList.toggle('is-active', slideIndex === currentSlide))
    dots.forEach((dot, dotIndex) => dot.classList.toggle('is-active', dotIndex === currentSlide))
  }

  prev?.addEventListener('click', () => {
    renderSlide((currentSlide - 1 + slides.length) % slides.length)
  })

  next?.addEventListener('click', () => {
    renderSlide((currentSlide + 1) % slides.length)
  })

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => renderSlide(index))
  })

  window.setInterval(() => {
    renderSlide((currentSlide + 1) % slides.length)
  }, 4500)
}

if (document.body.dataset.page === 'home') {
  initSectionSpy()
  initCarousel()
}
