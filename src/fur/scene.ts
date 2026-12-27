import * as THREE from 'three'
import { Badge } from './badge'
import { Brush } from './brush'
import { wearCoat } from './coats'
import { Eyes } from './eyes'
import { grow, shuffled } from './forms'
import { Pace } from './pace'
import { pair } from './pairing'
import { FIELD_UP, GROUP, mindRadius, ottoSize, PUSH, SHAPES, SHOT, STAGES, teamSpots, type Point, type Size, type Stage } from './shapes'
import { Pipeline } from './pipeline'
import { GROUPS } from './shader'
import { castShadow, shadowPlane } from './shadow'
import { Strands, STRIDE, type Coat } from './strands'

const FIELD_OF_VIEW = 24
/** At this distance the screen is exactly 2 units tall. */
const CAMERA_DISTANCE = 1 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))
const BADGE_DEPTH = 0.42
const INTRO_SECONDS = 2.1
/** Milliseconds a frame may spend growing shapes, and what it may spend when the reader is waiting for one. */
const GROW_BUDGET = 7
const GROW_BUDGET_WAITING = 13
/**
 * Milliseconds between frames. While something happens that is 60 a second, also on screens that could do 120.
 * The wind alone is slow enough for 30. Both leave a little slack, because frames never come exactly on time.
 */
const BUSY_GAP = 10
const CALM_GAP = 29
/** How long the wind goes on after the last thing that happened, and how long it takes to drop, in milliseconds. */
const LINGER = 6000
const LINGER_SMALL = 200
const DROP = 900
/** Shapes that are grown ahead of the reader. */
const AHEAD = 2
/** Pixels a press may wander and still be a tap. */
const TAP_SLOP = 9
const LAST = STAGES.length - 1
/** A shape keeps this height, where the screen is 2, even when the words leave less. */
const LEAST_HEIGHT = 0.5
/** How much of the screen's width a shape may take, where 2 is all of it. */
const BREADTH: Partial<Record<Stage, number>> = { pipeline: 1.4 }
/** On a phone the agent leaves room for the names beside its ring. */
const BREADTH_TALL: Partial<Record<Stage, number>> = { pipeline: 1.5, mind: 1.54 }
const at = (stage: Stage) => STAGES.indexOf(stage)

const { abs, max, min, floor, round, sin, exp, hypot, PI } = Math
const clamp = THREE.MathUtils.clamp
const smooth = (value: number, from: number, to: number) => THREE.MathUtils.smoothstep(value, from, to)
const mix = THREE.MathUtils.lerp
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** The two lettered sheets fill the whole screen. */
const isSheet = (stage: Stage) => stage === 'hero' || stage === 'contact'
/** Chapters that face the viewer, because their eyes do. */
const FACING = new Set<Stage>(['hero', 'team', 'mind', 'otto', 'contact'])

export interface SceneOptions {
  canvas: HTMLCanvasElement
  photo: HTMLImageElement
  /** The tall element whose scroll drives the story. Its first child is pinned. */
  track: HTMLElement
  dark: boolean
  /** Reduced motion. Nothing moves by itself and shapes swap instead of morphing. */
  still: boolean
  /** The pixels between a chapter's headline and its text, where its shape goes. Without `left` and `right` it is centred. */
  roomFor(stage: Stage): { top: number; bottom: number; left?: number; right?: number }
  /** Whether something lies over the scene, so drawing it is a waste. */
  isCovered(): boolean
  /** The phone took the GPU away twice, so it can't carry the scene. */
  onGiveUp(): void
  onFrame(scene: Scene): void
}

/** One coat of fur that turns into every chapter of the story, under one camera that never cuts. */
export class Scene {
  readonly pipeline = new Pipeline()
  /** Lit parts, set from the page. They ease toward these. */
  readonly lights = new Float32Array(GROUPS)
  time = 0
  /** Where the story is, as a chapter number with a fraction. */
  progress = 0
  /** Where the edge between two chapters' colours is, as a share of the screen's width. It starts below 0 and ends above 1. */
  wave = 0

  private readonly renderer: THREE.WebGLRenderer
  private readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50)
  private readonly world = new THREE.Scene()
  private readonly brush = new Brush()
  private readonly strands: Strands
  private readonly badge: Badge
  /** The lead's eyes, which become the mind's and then Otto's. */
  private readonly eyes = new Eyes()
  private readonly crew = Array.from({ length: 5 }, () => new Eyes('#10251d', false))
  private readonly pace = new Pace()
  private readonly order: Uint32Array
  private readonly shadows = STAGES.map(() => shadowPlane())
  private readonly matrices = STAGES.map(() => new THREE.Matrix4())
  private readonly abort = new AbortController()
  private readonly small = min(innerWidth, innerHeight) < 600

  /** The chapters whose shapes are grown. They always form one unbroken run. */
  private readonly grown = new Set<number>()
  /** The first and last of that run, in the order they are drawn, because the next shape is paired with one of them. */
  private readonly ends = new Map<number, Coat>()
  private growing: Generator<void> | null = null
  private sizes: Size[] = []
  private centres: { x: number; y: number }[] = []
  private width = 0
  private height = 0
  private aspect = 1
  private pixels = 1

  private from = 0
  private to = 1
  private morph = 0
  private zoom = 1
  private readonly centre = { x: 0, y: 0 }
  private journey: { fromY: number; toY: number; started: number; duration: number } | null = null

  private readonly mouse = new THREE.Vector2()
  private readonly tilt = new THREE.Vector2()
  private hasPointer = false
  private pressed: { x: number; y: number } | null = null
  private intro: number
  private last = performance.now()
  /** Until then every frame counts. */
  private busyUntil = 0
  /** Until then half of them will do. After it the wind drops and nothing is drawn, so a phone in the hand stays cool. */
  private calmUntil = 0
  /** 1 while the wind blows, and 0 when everything stands still. */
  private wind = 1
  private wasBusy = false
  private frameId = 0

  constructor(private readonly options: SceneOptions) {
    const { canvas, photo, still } = options
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0, 0)
    // Asking for errors makes the page wait until every shader is ready.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.camera.position.z = CAMERA_DISTANCE
    this.strands = new Strands(this.small ? 64_000 : 130_000, this.small ? 2 : 3, STAGES.length, this.pipeline.texture, this.brush.texture)
    this.order = shuffled(this.strands.count)
    this.badge = new Badge(this.renderer, photo, still)
    const sun = new THREE.DirectionalLight('#ffffff', 1.4)
    sun.position.set(-2, 4, 5)
    this.world.add(
      ...this.shadows,
      this.strands.mesh,
      this.badge.group,
      this.eyes.group,
      ...this.crew.map((eyes) => eyes.group),
      sun,
      new THREE.HemisphereLight('#ffffff', '#9080ff', 0.9)
    )
    if (still) this.strands.uniforms.uWind.value = 0

    this.wear(options.dark)
    this.resize()
    this.intro = still || this.progress > 0.3 ? 1 : 0
    this.listen()
    this.wake(INTRO_SECONDS * 1000)
    this.frame(performance.now())
  }

  wear(dark: boolean) {
    wearCoat(this.strands, dark ? 'dark' : 'light')
    for (const shadow of this.shadows) shadow.userData.strength = dark ? 0.42 : 0.2
    this.redraw()
  }

  /** Shows a change. With reduced motion that takes one frame. */
  redraw() {
    if (this.options.still) this.start()
    else this.wake()
  }

  /** Draws every frame for a while. */
  wake(milliseconds = 600) {
    this.busyUntil = max(this.busyUntil, performance.now() + milliseconds)
    this.stir(milliseconds + (this.small ? LINGER_SMALL : LINGER))
  }

  /** Keeps things moving gently for a while. */
  private stir(milliseconds: number) {
    this.calmUntil = max(this.calmUntil, performance.now() + milliseconds)
    this.start()
  }

  private start() {
    if (this.frameId || this.abort.signal.aborted) return
    this.last = performance.now()
    this.frameId = requestAnimationFrame((now) => this.frame(now))
  }

  /** Plays the story through to a chapter. */
  travel(stage: Stage) {
    const { track, still } = this.options
    const toY = track.offsetTop + (at(stage) / LAST) * this.span
    if (still) {
      scrollTo({ top: toY, behavior: 'instant' })
      return
    }
    const chapters = abs(at(stage) - this.progress)
    this.journey = { fromY: scrollY, toY, started: performance.now(), duration: clamp(700 + chapters * 190, 800, 2400) }
    track.classList.add('travelling')
    this.wake()
  }

  /** Leans everything the way a phone is held. Both run from -1 to 1. */
  lean(x: number, y: number) {
    // A hand is never quite still. Only the badge is worth waking up for.
    if (this.progress < 0.5 && hypot(this.mouse.x - x, this.mouse.y - y) > 0.04) this.stir(500)
    else if (!this.frameId) return
    this.mouse.set(x, y)
    this.badge.lookX = x
    this.badge.sway = x * 0.6
  }

  /** Where a point of a chapter's shape is on screen, in pixels. */
  place(stage: Stage, point: Point): [x: number, y: number] {
    const { x, y } = new THREE.Vector3(...point).applyMatrix4(this.matrices[at(stage)]).project(this.camera)
    return [((x + 1) / 2) * this.width, ((1 - y) / 2) * this.height]
  }

  sizeOf(stage: Stage) {
    return this.sizes[at(stage)]
  }

  dispose() {
    this.abort.abort()
    cancelAnimationFrame(this.frameId)
    this.strands.dispose()
    this.renderer.dispose()
  }

  // ---- Layout

  private get span() {
    return this.options.track.offsetHeight - this.height
  }

  private resize() {
    const { canvas } = this.options
    const width = document.documentElement.clientWidth
    const height = canvas.getBoundingClientRect().height
    // Phones change height while their toolbars slide. That is no reason to grow everything again.
    if (width === this.width && abs(height - this.height) < 120) return
    this.width = width
    this.height = height
    this.aspect = width / height
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
    this.strands.uniforms.uAspect.value = this.aspect
    this.strands.uniforms.uFieldUp.value = this.aspect < 0.8 ? FIELD_UP : 0
    this.fit()
    this.regrow()
  }

  private regrow() {
    this.progress = round(this.target())
    this.grown.clear()
    this.ends.clear()
    this.growing = null
    for (const _ of this.growStage(this.progress)); // the first one can't wait
    this.redraw()
  }

  private get pixelRatio() {
    return min(devicePixelRatio, this.small ? 2 : 1.5) * this.pixels
  }

  /** Gives every shape the room its text leaves it. */
  private fit() {
    const unit = 2 / this.height
    const { aspect } = this
    STAGES.forEach((stage, i) => {
      if (isSheet(stage)) {
        this.sizes[i] = { width: aspect * 2, height: 2, aspect }
        this.centres[i] = { x: 0, y: 0 }
        return
      }
      const { top, bottom, left, right } = this.options.roomFor(stage)
      const tall = aspect < 0.8
      const breadth = (tall ? BREADTH_TALL : BREADTH)[stage] ?? (tall ? 1.8 : 1.5)
      const beside = left !== undefined && right !== undefined
      this.sizes[i] = { width: beside ? (right - left) * unit : aspect * breadth, height: max(LEAST_HEIGHT, (bottom - top) * unit), aspect }
      this.centres[i] = { x: beside ? ((left + right) / 2) * unit - aspect : 0, y: 1 - ((top + bottom) / 2) * unit }
    })
  }

  // ---- Growing. Each shape is paired with the one beside it, so they grow outward from where the reader is.

  private *growStage(index: number): Generator<void> {
    const stage = STAGES[index]
    const size = this.sizes[index]
    const forms = SHAPES[stage](size)
    yield
    const { count } = this.strands
    const made: Coat = new Float32Array(count * STRIDE)
    const length = isSheet(stage) ? (this.small ? 0.029 : 0.046) : 0.034
    const spacing = yield* grow(made, index, forms, length, this.order)

    const before = this.ends.get(index - 1)
    const after = this.ends.get(index + 1)
    const drawn: Coat = new Float32Array(made.length)
    const source = before
      ? yield* pair(before, made, STAGES[index - 1], stage)
      : after
        ? yield* pair(made, after, stage, STAGES[index + 1])
        : null
    this.strands.begin(index)
    for (let i = 0; i < count; i++) {
      const slot = source && before ? source[i] : i
      const from = source && !before ? source[i] : i
      for (let n = 0; n < STRIDE; n++) drawn[slot * STRIDE + n] = made[from * STRIDE + n]
      this.strands.set(index, slot, drawn)
      if (i % 8000 === 0) yield
    }
    yield
    this.strands.finish(index, spacing, this.renderer)
    yield
    // The layers are pulled apart, so one flat shadow can't belong to them.
    if (!isSheet(stage) && stage !== 'layers') castShadow(this.shadows[index], forms, size.width, size.height)
    this.grown.add(index)
    this.ends.set(index, drawn)
    const { first, last } = this.reach
    for (const end of this.ends.keys()) if ((end !== first || end === 0) && (end !== last || end === LAST)) this.ends.delete(end)
  }

  private get reach() {
    const indexes = [...this.grown]
    return { first: min(...indexes), last: max(...indexes) }
  }

  /** The next shape to grow, or null when enough of them are there. */
  private nextToGrow(target: number) {
    const { first, last } = this.reach
    const forward = min(LAST, Math.ceil(target) + AHEAD) - last
    const back = first - max(0, floor(target) - 1)
    if (forward <= 0 && back <= 0) return null
    return forward > 0 && (forward >= back || target > last) ? last + 1 : first - 1
  }

  private growAhead(target: number) {
    const { first, last } = this.reach
    const waiting = target > last || target < first
    const deadline = performance.now() + (waiting ? GROW_BUDGET_WAITING : GROW_BUDGET)
    while (performance.now() < deadline) {
      if (!this.growing) {
        const next = this.nextToGrow(target)
        if (next === null) return
        this.growing = this.growStage(next)
      }
      if (this.growing.next().done) this.growing = null
    }
  }

  // ---- Input

  private listen() {
    const { signal } = this.abort
    const { canvas, track } = this.options
    const pin = track.firstElementChild as HTMLElement
    // Without this a lost GPU leaves a white box over the page. three.js draws again when it comes back.
    let losses = 0
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        canvas.style.visibility = 'hidden'
        if (++losses > 1) this.options.onGiveUp()
      },
      { signal }
    )
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        canvas.style.visibility = ''
        this.regrow()
      },
      { signal }
    )

    addEventListener('resize', () => this.resize(), { signal })
    // A dialog that closes uncovers the scene. The event doesn't bubble.
    document.addEventListener('close', () => this.redraw(), { signal, capture: true })
    // A browser may have dropped the picture of a page that was away.
    document.addEventListener('visibilitychange', () => !document.hidden && this.redraw(), { signal })
    addEventListener('scroll', () => this.redraw(), { signal, passive: true })
    for (const type of ['wheel', 'touchstart'] as const) addEventListener(type, () => this.endJourney(), { signal, passive: true })

    addEventListener(
      'pointermove',
      (event) => {
        // A finger scrolls. Only a mouse, or a finger that holds the badge, points.
        if (event.pointerType === 'touch' && !this.badge.isHeld) return
        this.wake()
        this.hasPointer = event.pointerType === 'mouse'
        this.point(event)
        this.badge.lookX = this.mouse.x
        if (this.badge.isHeld) this.badge.drag(this.inBadgeUnits(event))
        else if (!this.options.still) this.brush.stroke(event.clientX / this.width, 1 - event.clientY / this.height, this.aspect, 0.12)
        pin.classList.toggle('can-grab', this.hasPointer && this.isOnBadge(event))
      },
      { signal, passive: true }
    )
    document.documentElement.addEventListener('pointerleave', () => this.brush.lift(), { signal })

    pin.addEventListener(
      'pointerdown',
      (event) => {
        if (!this.isOnBadge(event)) return
        this.badge.grab(this.inBadgeUnits(event))
        this.pressed = { x: event.clientX, y: event.clientY }
        pin.setPointerCapture(event.pointerId)
        pin.classList.add('is-grabbing')
      },
      { signal }
    )
    // Without these the browser selects text or scrolls the page instead of pulling the badge.
    pin.addEventListener('mousedown', (event) => this.badge.isHeld && event.preventDefault(), { signal })
    pin.addEventListener('touchmove', (event) => this.badge.isHeld && event.preventDefault(), { signal, passive: false })

    const release = (event: PointerEvent) => {
      if (!this.badge.isHeld || !this.pressed) return
      this.badge.release()
      this.wake(2500)
      const tapped = event.type === 'pointerup' && hypot(event.clientX - this.pressed.x, event.clientY - this.pressed.y) < TAP_SLOP
      if (tapped) {
        this.badge.flip(this.options.still)
        this.redraw()
      }
      pin.classList.remove('is-grabbing')
    }
    // Only a click counts as a tap when a browser is asked for something, so the page hears about it from here.
    pin.addEventListener('click', (event) => this.isOnBadge(event as PointerEvent) && track.dispatchEvent(new Event('badge-tap')), {
      signal,
    })
    pin.addEventListener('pointerup', release, { signal })
    pin.addEventListener('pointercancel', release, { signal })
  }

  private point(event: PointerEvent) {
    this.mouse.set((event.clientX / this.width) * 2 - 1, 1 - (event.clientY / this.height) * 2)
  }

  private isOnBadge(event: PointerEvent) {
    if (this.progress > 0.4 || (event.target as Element).closest('a, button')) return false
    const pointer = new THREE.Vector2((event.clientX / this.width) * 2 - 1, 1 - (event.clientY / this.height) * 2)
    return this.badge.isUnder(pointer, this.camera)
  }

  private inBadgeUnits(event: PointerEvent) {
    const { position, scale } = this.badge.group
    const nearer = (CAMERA_DISTANCE - position.z) / CAMERA_DISTANCE
    const x = ((event.clientX / this.width) * 2 - 1) * this.aspect * nearer
    const y = (1 - (event.clientY / this.height) * 2) * nearer
    return new THREE.Vector3((x - position.x) / scale.x, (y - position.y) / scale.x, 0)
  }

  // ---- Every frame

  private frame(now: number) {
    const { still } = this.options
    cancelAnimationFrame(this.frameId)
    this.frameId = 0
    if (this.options.isCovered()) return
    const target = this.target()
    const isGrowing = this.growing !== null || this.nextToGrow(target) !== null
    if (!still) {
      const isBusy = this.intro < 1 || this.journey !== null || now < this.busyUntil
      const isAwake = isBusy || now < this.calmUntil || this.wind > 0
      if (isAwake || isGrowing) this.frameId = requestAnimationFrame((next) => this.frame(next))
      if (now - this.last < (isBusy ? BUSY_GAP : CALM_GAP)) return
      if (isBusy && this.wasBusy && !isGrowing) this.keepPace(now - this.last)
      this.wasBusy = isBusy
      if (!isAwake) {
        this.growAhead(target)
        return
      }
    }
    const dt = min(0.05, (now - this.last) / 1000)
    this.last = now
    if (!still) {
      const goal = now < this.calmUntil ? 1 : 0
      this.wind = clamp(this.wind + (goal ? dt * 4 : (-dt * 1000) / DROP), 0, 1)
      this.time += dt * this.wind
    }

    if (this.journey) this.advanceJourney(now)
    this.growAhead(target)
    this.follow(target, dt)
    if (still && isGrowing) this.redraw()

    this.moveCamera(dt)
    this.easeLights(dt)
    this.runPipeline(dt)
    this.openEyes(dt)
    this.hangBadge(dt)
    this.brush.step(dt, this.weight('hero') > 0.5 || this.weight('contact') > 0.5 ? 2.6 : 1.1)

    this.intro = this.progress > 0.3 ? 1 : min(1, this.intro + dt / INTRO_SECONDS)
    const { uniforms } = this.strands
    uniforms.uIntro.value = this.intro
    uniforms.uTime.value = this.time + 3
    this.options.onFrame(this)
    this.renderer.render(this.world, this.camera)
  }

  private keepPace(milliseconds: number) {
    const effort = this.pace.frame(milliseconds)
    if (!effort) return
    this.pixels = effort.pixels
    this.strands.thin(effort.strands)
    this.renderer.setPixelRatio(this.pixelRatio)
  }

  private target() {
    const { track, still } = this.options
    const progress = clamp((scrollY - track.offsetTop) / this.span, 0, 1) * LAST
    return still ? round(progress) : progress
  }

  private follow(target: number, dt: number) {
    // A shape that isn't grown yet can't be shown, so the story waits at the last one that is.
    const { first, last } = this.reach
    const goal = clamp(target, first, last)
    if (this.options.still) this.progress = goal
    else {
      if (abs(goal - this.progress) > 1.4) this.progress = goal - Math.sign(goal - this.progress) * 1.2
      this.progress += (goal - this.progress) * (1 - exp(-dt * 9))
      if (abs(goal - this.progress) < 1e-4) this.progress = goal
    }
    this.from = min(LAST - 1, floor(this.progress))
    this.to = this.from + 1
    const between = this.progress - this.from
    // The page and its layers share a front, so it is there before the others slide out from behind it.
    const isOpening = STAGES[this.to] === 'layers'
    this.morph = isOpening ? smooth(between, 0.1, 0.44) : smooth(between, 0.2, 0.82)
    this.wave = -0.1 + 1.25 * (isOpening ? smooth(between, 0.1, 0.4) : smooth(between, 0.26, 0.7))
  }

  private advanceJourney(now: number) {
    const { fromY, toY, started, duration } = this.journey!
    const elapsed = clamp((now - started) / duration, 0, 1)
    scrollTo({ top: mix(fromY, toY, easeInOut(elapsed)), behavior: 'instant' })
    if (elapsed === 1) this.endJourney()
  }

  private endJourney() {
    this.journey = null
    this.options.track.classList.remove('travelling')
  }

  /** How much of what is on screen belongs to a chapter. */
  weight(stage: Stage) {
    const index = at(stage)
    return index === this.from ? 1 - this.morph : index === this.to ? this.morph : 0
  }

  private moveCamera(dt: number) {
    const { from, to, progress } = this
    const between = progress - from
    const glide = smooth(between, 0.02, 0.98)
    const follow = 1 - exp(-dt * 5)
    this.tilt.x += (this.mouse.x - this.tilt.x) * follow
    this.tilt.y += (this.mouse.y - this.tilt.y) * follow

    const facing = max(...[from, to].map((i) => (FACING.has(STAGES[i]) ? this.weight(STAGES[i]) : 0)))
    const loose = this.options.still ? 0 : 1 - facing
    const [a, b] = [SHOT[STAGES[from]], SHOT[STAGES[to]]]
    const turn = new THREE.Euler(
      mix(a[0], b[0], glide) - this.tilt.y * 0.14 * loose,
      mix(a[1], b[1], glide) + (this.tilt.x * 0.22 + sin(this.time * 0.5) * 0.03) * loose,
      mix(a[2], b[2], glide)
    )
    this.zoom = 1 + (PUSH[STAGES[from]] ?? 0) * sin(PI * smooth(between, 0.1, 0.92))
    this.centre.x = mix(this.centres[from].x, this.centres[to].x, glide)
    this.centre.y = mix(this.centres[from].y, this.centres[to].y, glide) + sin(this.time * 1.4) * 0.01 * this.weight('mind')

    // The layers slide out from behind the page, and the agent's ring turns as it leaves.
    const open = smooth(progress - at('layers'), -0.62, -0.02)
    const spin = -smooth(progress - at('mind'), 0.12, 0.95) * 1.4
    for (const i of [from, to]) {
      const stage = STAGES[i]
      const matrix = this.matrices[i]
      matrix.makeRotationFromEuler(new THREE.Euler(turn.x, turn.y, turn.z + (stage === 'mind' ? spin : 0)))
      matrix.scale(new THREE.Vector3(this.zoom, this.zoom, this.zoom * (stage === 'layers' ? 0.34 + 0.66 * open : 1)))
      matrix.setPosition(this.centre.x, this.centre.y + (stage === 'otto' ? this.eyes.hop(this.time) : 0), 0)
    }
    this.shadows.forEach((shadow, i) => {
      const settled = smooth(this.weight(STAGES[i]), 0.62, 1)
      shadow.visible = settled > 0 && Boolean(shadow.material.map)
      shadow.material.opacity = settled * shadow.userData.strength
      if (!shadow.visible) return
      shadow.quaternion.setFromEuler(turn)
      shadow.position.set(this.centre.x + 0.02, this.centre.y - 0.07, -0.14)
    })

    const { uniforms } = this.strands
    uniforms.uFromMatrix.value.copy(this.matrices[from])
    uniforms.uToMatrix.value.copy(this.matrices[to])
    uniforms.uWave.value = this.wave
    this.strands.show(from, to, this.morph)
  }

  private easeLights(dt: number) {
    const rate = this.options.still ? 1 : 1 - exp(-dt * 12)
    const isBlinking = !this.options.still && abs(this.progress - at('cursor')) < 0.1 && this.time % 1.1 > 0.62
    const lit = this.strands.uniforms.uGroups.value
    for (let group = 0; group < GROUPS; group++) {
      const goal = group === GROUP.blink && isBlinking ? -1.9 : this.lights[group]
      lit[group] += (goal - lit[group]) * rate
    }
  }

  private runPipeline(dt: number) {
    const { uniforms } = this.strands
    const shown = this.weight('pipeline')
    uniforms.uFlowOn.value = smooth(shown, 0.35, 0.95)
    if (shown < 0.05) return
    const { x, y } = this.centres[at('pipeline')]
    const { width, height } = this.sizeOf('pipeline')
    uniforms.uFlowRect.value.set(x, y, width, height)
    this.pipeline.step(this.options.still ? 0 : dt * this.wind, this.time)
    uniforms.uCut.value = this.options.still ? Number(this.pipeline.cut) : this.pipeline.cutAmount
  }

  private openEyes(dt: number) {
    const { zoom, progress } = this
    const { x, y } = this.centre
    const common = {
      mouse: { x: this.mouse.x * this.aspect, y: this.mouse.y },
      time: this.time,
      dt,
      strokable: this.hasPointer && !this.options.still,
    }
    const spots = teamSpots(this.sizeOf('team'))
    const sizes = [spots[0].radius * 2, mindRadius(this.sizeOf('mind')) * 2, ottoSize(this.sizeOf('otto'))]
    const role = clamp(progress - at('team'), 0, 2)
    const earlier = min(1, floor(role))
    const size = zoom * (role === 0 ? sizes[0] : role === 2 ? sizes[2] : mix(sizes[earlier], sizes[earlier + 1], this.morph))
    const shown =
      progress < at('team') ? smooth(this.weight('team'), 0.8, 0.97) : progress > at('otto') ? smooth(this.weight('otto'), 0.55, 0.95) : 1
    this.eyes.update({ ...common, x, y, size, shown })
    // A ball bulges more than Otto does.
    this.eyes.group.position.z = (1 - smooth(progress, at('mind') + 0.3, at('mind') + 0.85)) * size * 0.12

    this.crew.forEach((eyes, i) => {
      const spot = spots[i + 1]
      const open = smooth(this.weight('team'), 0.8 + i * 0.03, 0.9 + i * 0.02)
      eyes.update({ ...common, x: x + spot.x * zoom, y: y + spot.y * zoom, size: spot.radius * 2 * zoom, shown: open })
      eyes.group.position.z = spot.radius * 0.36
    })
  }

  /** The badge is pulled up and out as the story starts. */
  private hangBadge(dt: number) {
    const gone = smooth(this.progress, 0.12, 0.75)
    const { group, position } = this.badge
    const card = this.strands.uniforms.uCard.value
    card.z = 0
    group.visible = gone < 1
    if (!group.visible) return
    const tall = this.aspect < 0.8
    const scale = tall ? 0.14 : 0.2
    group.scale.setScalar(scale)
    group.position.set(this.aspect * (tall ? 0.4 : 0.34), (tall ? 1.09 : 1.18) + gone * 2.1, BADGE_DEPTH)
    if (!this.options.still) this.badge.step(dt)
    // The dent it leaves in the coat is seen past it, so it sits a little further out.
    const nearer = CAMERA_DISTANCE / (CAMERA_DISTANCE - BADGE_DEPTH)
    const x = (group.position.x + position.x * scale) * nearer + 0.03
    const y = (group.position.y + position.y * scale) * nearer - 0.05
    card.set(x, y, this.weight('hero') * 0.9, scale * 1.95)
  }
}
