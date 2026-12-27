/** Switches the theme. The new one spreads out from the button. */
export async function switchTheme(button: HTMLElement) {
  const root = document.documentElement
  const next = root.classList.contains('dark') ? 'light' : 'dark'
  const apply = () => {
    // Picking what the system already uses means following the system again.
    if (next === (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) localStorage.removeItem('theme')
    else localStorage.setItem('theme', next)
    document.dispatchEvent(new Event('theme-picked'))
  }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()

  const box = button.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  root.classList.add('switching-theme')
  const transition = document.startViewTransition(apply)
  try {
    await transition.ready
    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 750, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
    )
    await transition.finished
  } finally {
    root.classList.remove('switching-theme')
  }
}
