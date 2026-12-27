import { CAREER_END, CAREER_START, CV_LINES, ROLES } from '~/data/profile'
import { Scene } from '~/fur/scene'
import { careerLayout, COMPANY_ORDER, GROUP, keyLayout, POSE, ringPoint, ringRadius, type Stage } from '~/fur/shapes'
import { hasWebGL, plainCoat, type Coat } from './plain'
import { searchCv } from '~/lib/cvSearch'

const FONTS = ['800 90px Outfit', '700 90px Outfit', '600 40px Outfit', '500 40px Outfit', '600 40px Geist', '500 40px GeistMono']

/** Which dock link each stage belongs to. */
const SECTION: Record<Stage, string | null> = {
  hero: null,
  career: 'career',
  agent: 'career',
  pipeline: 'career',
  skills: 'skills',
  otto: 'projects',
  lumen: 'projects',
  cardwatch: 'projects',
  more: 'projects',
  ask: 'ask',
  contact: 'contact',
}
/** Where each dock link lands. */
const LANDING: Record<string, Stage> = { top: 'hero', career: 'career', skills: 'skills', projects: 'otto', ask: 'ask', contact: 'contact' }

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const findAll = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)]

/** A looping spotlight. It is 1 when `clock` passes `slot`, and fades on both sides. */
const pulse = (clock: number, slot: number) => Math.max(0, 1 - Math.abs(clock - slot))

export async function mountHome() {
  const abort = new AbortController()
  const { signal } = abort
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas = find<HTMLCanvasElement>('#coat')

  revealHeadings(signal)

  const photo = new Image()
  photo.src = canvas.dataset.photo!
  await Promise.all([photo.decode(), ...FONTS.map((font) => document.fonts.load(font))])
  if (!canvas.isConnected) return () => abort.abort()

  const onFrame: ((scene: Coat) => void)[] = []
  const hooks = {
    still,
    onStage: (stage: Stage) => document.dispatchEvent(new CustomEvent('chapter', { detail: { section: SECTION[stage] } })),
    onFrame: (current: Coat) => onFrame.forEach((run) => run(current)),
  }
  const furry = hasWebGL()
  // Set first, because the plain styles change the layout that everything below measures.
  document.documentElement.dataset.coat = furry ? 'growing' : 'none'
  const scene: Coat = furry
    ? new Scene({ canvas, photo, dark: document.documentElement.classList.contains('dark'), ...hooks })
    : plainCoat(hooks)

  const theme = new MutationObserver(() => scene.wear(document.documentElement.classList.contains('dark')))
  theme.observe(document.documentElement, { attributeFilter: ['class'] })

  travelByLink(scene, signal)
  career(scene, signal)
  onFrame.push(agent(signal))
  onFrame.push(pipeline(scene, still, signal))
  onFrame.push(skills(still, signal))
  onFrame.push(playProjects)
  more(scene)
  ask(scene, still, signal)
  contact(signal)
  if (furry) document.documentElement.dataset.coat = 'ready'

  return () => {
    abort.abort()
    theme.disconnect()
    scene.dispose()
  }
}

function revealHeadings(signal: AbortSignal) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('seen')
    },
    { rootMargin: '0px 0px -12% 0px' }
  )
  for (const element of findAll('.home h2, .home .about, .home .left, .home .right')) observer.observe(element)
  signal.addEventListener('abort', () => observer.disconnect())
}

function travelByLink(scene: Coat, signal: AbortSignal) {
  document.addEventListener(
    'click',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/#"], a[href^="#"]')
      const id = link?.hash.slice(1)
      if (!id || !LANDING[id]) return
      event.preventDefault()
      const target = document.getElementById(id)!
      history.pushState(history.state, '', `#${id}`)
      scene.travel(LANDING[id], Math.round(target.getBoundingClientRect().top + scrollY))
    },
    // Ahead of Astro's router, which would jump there.
    { signal, capture: true }
  )
}

/** Lights the part under the pointer or the keyboard focus, and only that one. */
function lightOnHover(elements: HTMLElement[], change: (index: number | null) => void) {
  elements.forEach((element, i) => {
    element.addEventListener('pointerenter', () => change(i))
    element.addEventListener('focusin', () => change(i))
    element.addEventListener('pointerleave', () => change(null))
    element.addEventListener('focusout', () => change(null))
  })
}

function career(scene: Coat, signal: AbortSignal) {
  const stage = find('[data-stage="career"]')
  const buttons = findAll('.role')
  const articles = findAll('.details article')

  const pick = (index: number) => {
    ROLES.forEach((_, i) => (scene.lights[GROUP.role + i] = i === index ? 1 : 0))
    COMPANY_ORDER.forEach((company, i) => (scene.lights[GROUP.company + i] = company === ROLES[index].company ? 1 : 0))
    articles.forEach((article, i) => (article.hidden = i !== index))
    scene.redraw()
  }
  buttons.forEach((button, i) => {
    for (const type of ['pointerenter', 'focus', 'click']) button.addEventListener(type, () => pick(i))
  })
  pick(0)

  const place = () => {
    const width = stage.clientWidth
    const { roles } = careerLayout(innerWidth / innerHeight < 0.8)
    buttons.forEach((button, i) => {
      const box = roles[i]
      const label = button.querySelector<HTMLElement>('.label')!
      const gap = 32
      const right = (box.left + box.width) * width + gap
      const fitsRight = right + label.offsetWidth < width
      const left = box.left * width - gap - label.offsetWidth
      button.style.top = `${box.middle * 100}%`
      button.style.left = `${fitsRight ? box.left * width : left}px`
      button.style.width = `${box.width * width + gap + label.offsetWidth}px`
      button.style.setProperty('--bar', `${box.width * width}px`)
      button.dataset.company = ROLES[i].company
      button.classList.toggle('label-first', !fitsRight)
    })
    for (const year of findAll('.years span')) {
      year.style.left = `${((Number(year.dataset.year) - CAREER_START) / (CAREER_END - CAREER_START)) * 100}%`
    }
  }
  place()
  addEventListener('resize', place, { signal })
}

function agent(signal: AbortSignal) {
  const stage = find('[data-stage="agent"]')
  const stops = findAll('.agent li')
  let held: number | null = null
  lightOnHover(stops, (index) => (held = index))

  const place = () => {
    const { clientWidth: width, clientHeight: height } = stage
    const radius = ringRadius(width, height)
    const squash = Math.cos(POSE.agent![0])
    stops.forEach((stop, i) => {
      const [x, y] = ringPoint(i / stops.length, radius * (i ? 1.55 : 1.62))
      stop.style.setProperty('--x', `${width / 2 + x}px`)
      stop.style.setProperty('--y', `${height / 2 - y * squash}px`)
      stop.dataset.side = Math.abs(x) < 1 ? 'top' : x > 0 ? 'right' : 'left'
    })
  }
  place()
  addEventListener('resize', place, { signal })

  return (scene: Coat) => {
    const current = held ?? Math.floor(scene.time * 0.8) % stops.length
    stops.forEach((stop, i) => {
      scene.lights[GROUP.agent + i] = i === current ? 1 : 0
      stop.classList.toggle('on', i === current)
    })
  }
}

function pipeline(scene: Coat, still: boolean, signal: AbortSignal) {
  const count = find('.count')
  const caption = find('.caption')
  const button = find<HTMLButtonElement>('#cut')
  const flow = scene.pipeline

  button.addEventListener(
    'click',
    () => {
      flow.setCut(!flow.cut)
      button.setAttribute('aria-pressed', String(flow.cut))
      button.textContent = flow.cut ? 'Reconnect' : 'Cut the network'
      caption.textContent = flow.cut
        ? 'readings saved to local files until the connection returns'
        : 'readings delivered, and none were lost while it was down'
      scene.redraw()
    },
    { signal }
  )
  if (still) {
    count.textContent = '10,000'
    caption.textContent = 'readings a second'
    return () => {}
  }
  return () => {
    const readings = flow.cut ? flow.saved : flow.delivered
    count.textContent = (Math.floor(readings / 10) * 10).toLocaleString('en-US')
  }
}

/** A line and its key light up together. Left alone, the keys take turns. */
function skills(still: boolean, signal: AbortSignal) {
  const stage = find('[data-stage="skills"]')
  const lines = findAll('.skills .lines > li')
  const all = find('#all-skills')
  const more = find<HTMLButtonElement>('.skills .pill')
  const moreLabel = more.textContent
  const caps = lines.map(() => {
    const cap = document.createElement('i')
    cap.className = 'cap'
    return cap
  })
  stage.append(...caps)

  let held: number | null = null
  const hold = (index: number | null) => {
    held = index
    for (const parts of [lines, [...all.children]]) parts.forEach((part, i) => part.classList.toggle('on', i === index))
  }
  for (const parts of [lines, caps, [...all.children] as HTMLElement[]]) lightOnHover(parts, hold)

  more.addEventListener(
    'click',
    () => {
      const open = all.hidden
      all.hidden = !open
      lines[0].parentElement!.hidden = open
      more.setAttribute('aria-expanded', String(open))
      more.textContent = open ? 'Show less' : moreLabel
    },
    { signal }
  )

  const place = () => {
    const { clientWidth: width, clientHeight: height } = stage
    keyLayout(width, height).keys.forEach((key, i) => {
      caps[i].style.cssText = `left:${width / 2 + key.x}px;top:${height / 2 - key.y}px;width:${key.width}px;height:${key.height}px`
    })
  }
  place()
  addEventListener('resize', place, { signal })

  return (scene: Coat) => {
    const current = held ?? (still ? -1 : Math.floor(scene.time * 0.4) % lines.length)
    lines.forEach((_, i) => (scene.lights[GROUP.skill + i] = i === current ? 1.4 : 0))
  }
}

/** Many people have no mail app set up, and then an email link does nothing. So a click also copies the address. */
function contact(signal: AbortSignal) {
  const mail = find<HTMLAnchorElement>('.contact .mail')
  const copied = find('.contact .copied')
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

/** Lumen's chat plays through a run: the tool call, the streamed lines, then the approval. */
function playProjects(scene: Coat) {
  const clock = (scene.time * 0.8) % 8
  for (let part = 0; part < 6; part++) scene.lights[GROUP.lumen + part] = pulse(clock, part + 1) * 1.2
}

function more(scene: Coat) {
  const columns = 4
  lightOnHover(findAll('.more li'), (index) => {
    for (let i = 0; i < columns; i++) scene.lights[GROUP.more + i] = index !== null && i === index % columns ? 0.9 : 0
    scene.redraw()
  })
}

function ask(scene: Coat, still: boolean, signal: AbortSignal) {
  const form = find<HTMLFormElement>('.ask form')
  const input = find<HTMLInputElement>('.ask input')
  const answers = find('.answers')

  const answer = (question: string) => {
    const matches = searchCv(question)
    CV_LINES.forEach((_, line) => (scene.lights[GROUP.ask + line] = (matches.find((match) => match.line === line)?.strength ?? 0) * 1.5))
    scene.dimmed.add('ask')

    const asked = document.createElement('p')
    asked.className = 'asked'
    asked.textContent = question
    const replies = matches.map(({ line }) => {
      const reply = document.createElement('blockquote')
      const from = document.createElement('cite')
      from.textContent = CV_LINES[line].from
      reply.append(CV_LINES[line].text, from)
      return reply
    })
    if (!replies.length) {
      const reply = document.createElement('blockquote')
      reply.innerHTML = 'My CV doesn\'t cover that. <a href="#contact">Ask me directly</a>.'
      replies.push(reply)
    }
    answers.replaceChildren(asked, ...replies)
    if (!still) [asked, ...replies].forEach((element, i) => element.style.setProperty('--i', String(i)))
    scene.redraw()
  }

  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault()
      const question = input.value.trim()
      if (!question) return
      answer(question)
      input.value = ''
    },
    { signal }
  )
  for (const button of findAll('.questions button')) button.addEventListener('click', () => answer(button.textContent!), { signal })
}
