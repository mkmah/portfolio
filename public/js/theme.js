;(function () {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const picked = localStorage.getItem('theme')
    const dark = picked === 'dark' || (picked !== 'light' && prefersDark.matches)
    document.documentElement.classList.toggle('dark', dark)
  }

  apply()
  prefersDark.addEventListener('change', apply)
  document.addEventListener('theme-picked', apply)
  document.addEventListener('astro:after-swap', apply)
})()
