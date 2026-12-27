// Runs before the first paint, so the page never flashes the wrong theme.
// The theme follows the system until someone picks one with the button in the dock.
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
