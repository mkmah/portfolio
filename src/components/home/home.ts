import { STORY } from '~/data/story'
import { Scene } from '~/fur/scene'
import { GROUP, keyLayout, labelPoints, STAGES, type Stage } from '~/fur/shapes'
import { mountDialogs } from './dialogs'
import { listenToMotion } from './motion'

const FONTS = ['800 90px Outfit', '600 40px Outfit', '600 40px Geist', '500 40px GeistMono']
/** Millions of readings a day. */
const READINGS = 864
/** Up to this width everything stands in one column. The styles use the same number. */
const NARROW = 700
/** Pixels between a shape and the words around it. */
const AIR = 14

const find = <T extends HTMLElement>(selector: string, from: ParentNode = document) => from.querySelector<T>(selector)!
const findAll = <T extends HTMLElement>(selector: string, from: ParentNode = document) => [...from.querySelectorAll<T>(selector)]
const chapterOf = (stage: Stage) => find(`[data-stage='${stage}']`)

const smooth = (value: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** A spotlight that is 1 when `clock` passes `slot`, and fades on both sides. */
const pulse = (clock: number, slot: number) => Math.max(0, 1 - Math.abs(clock - slot))

export async function mountHome() {
  const abort = new AbortController()
  const { signal } = abort
  const root = document.documentElement
  const openDialog = mountDialogs(signal)
  copyOnClick(signal)
  if (location.hash === '#ask') openDialog('ask')

  let stop = () => {}
  const scene = await makeScene(signal, () => {
    delete root.dataset.coat
    stop()
  })
  if (!scene) return () => abort.abort()
  const forgetCrash = watchForCrash(signal)

  const theme = new MutationObserver(() => scene.wear(root.classList.contains('dark')))
  theme.observe(root, { attributeFilter: ['class'] })
  const isTouch = matchMedia('(hover: none)').matches
  if (isTouch) root.classList.add('one-swipe')
  root.dataset.coat = 'ready'

  stop = () => {
    forgetCrash()
    theme.disconnect()
    scene.dispose()
    root.classList.remove('one-swipe')
  }
  return () => {
    abort.abort()
    stop()
  }
}

/**
 * Leaves a note while the fur is on screen. A page that ends properly takes it away, so a note that is still there
 * means the browser gave up on the page. The script in the head then shows the plain page once.
 */
function watchForCrash(signal: AbortSignal) {
  const note = () => (document.hidden ? sessionStorage.removeItem('fur') : sessionStorage.setItem('fur', 'on'))
  const forget = () => sessionStorage.removeItem('fur')
  note()
  document.addEventListener('visibilitychange', note, { signal })
  addEventListener('pagehide', forget, { signal })
  return forget
}

/** Without WebGL there is no scene, and the styles lay the chapters out as a plain page. */
async function makeScene(signal: AbortSignal, onGiveUp: () => void) {
  const root = document.documentElement
  if (!root.dataset.coat) return null
  const canvas = find<HTMLCanvasElement>('#coat')
  const photo = new Image()
  photo.src = canvas.dataset.photo!
  await Promise.all([photo.decode(), ...FONTS.map((font) => document.fonts.load(font))])
  if (signal.aborted) return null

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const track = find('#story')
  // The browser can only guess where a chapter is, because they are all pinned to the same place.
  const linked = STAGES.indexOf(stageAt(location.hash) ?? 'hero')
  if (linked > 0)
    scrollTo({ top: track.offsetTop + (linked / (STAGES.length - 1)) * (track.offsetHeight - innerHeight), behavior: 'instant' })

  const parts = [words(), wipe(), chapterMarker(), pipeline(still, signal), labels(), skills(signal), lumen]
  let scene: Scene
  try {
    scene = new Scene({
      canvas,
      photo,
      track,
      still,
      dark: root.classList.contains('dark'),
      roomFor,
      isCovered: () => document.querySelector('dialog[open]') !== null,
      onGiveUp,
      onFrame: (current) => parts.forEach((run) => run(current)),
    })
  } catch (error) {
    console.warn('The fur needs WebGL, so this is the plain page.', error)
    delete root.dataset.coat
    return null
  }
  travelByLink(scene, signal)
  listenToMotion(scene, find<HTMLButtonElement>('#motion'), track, signal)
  return scene
}

/** The first chapter of the section a link points to. */
function stageAt(hash: string): Stage | undefined {
  const section = hash.slice(1)
  return section === 'top' ? 'hero' : STORY.find((chapter) => section && chapter.section === section)?.stage
}

function travelByLink(scene: Scene, signal: AbortSignal) {
  document.addEventListener(
    'click',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/#"], a[href^="#"]')
      const stage = link && stageAt(link.hash)
      if (!stage) return
      event.preventDefault()
      history.pushState(history.state, '', link.hash)
      scene.travel(stage)
    },
    // Ahead of Astro's router, which would jump there.
    { signal, capture: true }
  )
  // Every chapter can be reached with the keyboard, also the ones that are not on screen.
  document.addEventListener(
    'focusin',
    (event) => {
      const stage = (event.target as Element).closest<HTMLElement>('.chapter')?.dataset.stage as Stage | undefined
      if (stage && Math.abs(scene.progress - STAGES.indexOf(stage)) > 0.5) scene.travel(stage)
    },
    { signal }
  )
}

function roomFor(stage: Stage) {
  const chapter = chapterOf(stage)
  const header = find('header', chapter)
  const top = header.offsetTop + header.offsetHeight + AIR
  // Beside the words there is room for the keyboard over the whole height.
  if (stage === 'skills' && innerWidth > NARROW)
    return { top: innerHeight * 0.1, bottom: innerHeight * 0.86, left: innerWidth * 0.045, right: innerWidth * 0.46 }
  return { top, bottom: find('footer', chapter).offsetTop - AIR }
}

type Part = (scene: Scene) => void

/** Words are tied to the scroll like everything else. The headline leads and the detail follows. */
function words(): Part {
  const chapters = findAll('.chapter').map((element) => ({
    element,
    header: find('header', element),
    footer: find('footer', element),
  }))
  const show = (element: HTMLElement, opacity: number, y: number) => {
    element.style.opacity = String(opacity)
    element.style.transform = `translate3d(0, ${y}px, 0)`
  }
  return ({ progress }) =>
    chapters.forEach(({ element, header, footer }, i) => {
      const past = progress - i
      const isNear = Math.abs(past) < 0.7
      if (!isNear && element.dataset.near === undefined) return
      element.toggleAttribute('data-near', isNear)
      element.toggleAttribute('data-here', Math.abs(past) < 0.3)
      show(header, (i ? smooth(past, -0.34, -0.14) : 1) * (1 - smooth(past, 0.16, 0.32)), past * -150)
      show(footer, (i ? smooth(past, -0.22, -0.04) : 1) * (1 - smooth(past, 0.14, 0.28)), past * -220)
    })
}

/** Otto's chapter is on the other theme's page. Its colour comes and goes with the edge that recolours the fur. */
function wipe(): Part {
  const sheet = find('.wipe')
  const otto = STAGES.indexOf('otto')
  let last = ''
  return ({ progress, wave }) => {
    const edge = Math.min(1, Math.max(0, wave)) * 100
    const [left, right] = progress < otto - 1 || progress >= otto + 1 ? [0, 100] : progress < otto ? [0, 100 - edge] : [edge, 0]
    const clip = `inset(0 ${right}% 0 ${left}%)`
    if (clip === last) return
    last = clip
    sheet.style.clipPath = clip
    // Safari paints its bars with the colour of the body.
    document.body.classList.toggle('other-page', 100 - left - right > 50)
  }
}

/** Tells the dock which chapter is on screen. */
function chapterMarker(): Part {
  let last = -1
  return ({ progress }) => {
    const current = Math.round(progress)
    if (current === last) return
    last = current
    document.dispatchEvent(new CustomEvent('chapter', { detail: { section: STORY[current].section ?? null } }))
  }
}

function pipeline(still: boolean, signal: AbortSignal): Part {
  const chapter = chapterOf('pipeline')
  const index = STAGES.indexOf('pipeline')
  const [count, text, button] = [find('output', chapter), find('.text', chapter), find<HTMLButtonElement>('#cut')]
  const story = text.innerHTML
  let current: Scene | undefined

  button.addEventListener(
    'click',
    () => {
      if (!current) return
      const cut = !current.pipeline.cut
      current.pipeline.setCut(cut)
      button.setAttribute('aria-pressed', String(cut))
      button.textContent = cut ? 'Reconnect' : 'Cut the network'
      text.innerHTML = cut
        ? 'readings saved in the factory. <b>They wait for the connection.</b>'
        : 'readings a day. <b>None were lost while it was down.</b>'
      // Long enough to see the readings pile up, or flow again.
      current.wake(5000)
      current.redraw()
    },
    { signal }
  )

  return (scene) => {
    current = scene
    const past = scene.progress - index
    if (Math.abs(past) > 0.7) {
      // The next visit starts from the beginning.
      if (scene.pipeline.cut) button.click()
      if (text.innerHTML !== story) text.innerHTML = story
      return
    }
    const { cut, saved } = scene.pipeline
    count.textContent = cut
      ? still
        ? 'All'
        : (Math.floor(saved / 100) * 100).toLocaleString('en-US')
      : `${Math.round(READINGS * (still ? 1 : smooth(past, -0.34, -0.05)))} million`
  }
}

/** Names that hang on parts of the sculptures. */
function labels(): Part {
  const layers = findAll('.labels li', chapterOf('layers'))
  const mind = findAll('.labels li', chapterOf('mind'))
  const put = (scene: Scene, stage: Stage, elements: HTMLElement[], sideOf: (x: number, i: number) => string) => {
    const past = scene.progress - STAGES.indexOf(stage)
    if (Math.abs(past) > 0.7) return
    const points = labelPoints(stage, scene.sizeOf(stage))
    elements.forEach((element, i) => {
      const [x, y] = scene.place(stage, points[i])
      element.style.opacity = String(smooth(past, -0.2 + i * 0.02, -0.1 + i * 0.02) * (1 - smooth(past, 0.16, 0.3)))
      element.style.transform = `translate(${x}px, ${y}px) ${sideOf(x, i)}`
    })
  }
  return (scene) => {
    put(scene, 'layers', layers, (_, i) => (i === 2 ? 'translate(-50%, -100%)' : 'translate(-50%, 0)'))
    put(scene, 'mind', mind, (x) => {
      const side = (x - innerWidth / 2) / (innerWidth * 0.1)
      if (innerWidth < 700) return `translate(${-50 + Math.max(-1, Math.min(1, side)) * 26}%, 0)`
      // The one at the top would lie on the ring, so it goes above it.
      return `translate(${-100 * (1 - smooth(side, -0.7, -0.2))}%, ${Math.abs(side) < 0.4 ? -110 : -50}%)`
    })
  }
}

/** A key and its line belong together, so pointing at either lights up both. A click opens all tools of that group. */
function skills(signal: AbortSignal): Part {
  const index = STAGES.indexOf('skills')
  const chapter = chapterOf('skills')
  const caps = findAll('.caps button', chapter)
  const lines = findAll('.lines li', chapter)
  let pointed = -1
  let current: Scene | undefined
  const point = (i: number) => {
    pointed = i
    lines.forEach((line, n) => line.classList.toggle('on', n === i))
    current?.redraw()
  }
  for (const elements of [caps, lines]) {
    elements.forEach((element, i) => {
      element.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && point(i), { signal })
      element.addEventListener('pointerleave', () => point(-1), { signal })
      element.addEventListener('focus', () => point(i), { signal })
      element.addEventListener('blur', () => point(-1), { signal })
    })
  }

  return (scene) => {
    current = scene
    lines.forEach((_, i) => (scene.lights[GROUP.skill + i] = i === pointed ? 1.4 : 0))
    if (Math.abs(scene.progress - index) > 0.7) return
    const size = scene.sizeOf('skills')
    const unit = innerWidth / (2 * size.aspect)
    const { cap, keys } = keyLayout(size.width, size.height)
    keys.forEach((key, i) => {
      const [x, y] = scene.place('skills', [key.x, key.y, cap * 0.2])
      caps[i].style.cssText =
        `width:${key.width * unit}px;height:${key.height * unit}px;transform:translate(${x}px, ${y}px) translate(-50%, -50%)`
    })
  }
}

/** Lumen's chat plays through a run: the tool call, the streamed lines, then the approval. */
function lumen(scene: Scene) {
  const clock = (scene.time * 0.8) % 8
  for (let part = 0; part < 7; part++) scene.lights[GROUP.lumen + part] = pulse(clock, part + 1) * 1.2
}

/** Many people have no mail app set up, and then an email link does nothing. So a click also copies the address. */
function copyOnClick(signal: AbortSignal) {
  const mail = find<HTMLAnchorElement>('.mail')
  const copied = find('.copied')
  let timer = 0
  mail.addEventListener(
    'click',
    async () => {
      try {
        await navigator.clipboard.writeText(mail.textContent!.trim())
      } catch {
        return
      }
      copied.textContent = 'Copied'
      clearTimeout(timer)
      timer = window.setTimeout(() => (copied.textContent = ''), 2400)
    },
    { signal }
  )
}
