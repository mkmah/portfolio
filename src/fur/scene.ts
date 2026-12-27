import * as THREE from 'three'
import { Badge } from './badge'
import { Brush } from './brush'
import { wearCoat } from './coats'
import { Eyes } from './eyes'
import { grow, shuffled, type Form } from './forms'
import { Pace } from './pace'
import { Pipeline } from './pipeline'
import { GROUPS } from './shader'
import { askBalls, GROUP, ottoSize, POSE, SHAPES, STAGES, type Stage } from './shapes'
import { Strands } from './strands'

const FIELD_OF_VIEW = 24
/** At this distance the screen is exactly 2 units tall. */
const CAMERA_DISTANCE = 1 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))
const BADGE_HEIGHT = 0.42
const INTRO_SECONDS = 2.1
/** Milliseconds a frame may spend growing shapes that are not on screen yet. */
const GROW_BUDGET = 5

const { abs, max, min, floor, exp, hypot } = Math
const clamp = THREE.MathUtils.clamp
const smooth = (value: number, from: number, to: number) => THREE.MathUtils.smoothstep(value, from, to)
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2)

/** The part of the scroll between two stages in which the strands fly. Later where text sits under the stage. */
const FLIGHT_WINDOW: Partial<Record<Stage, [number, number]>> = { career: [0.4, 0.98], pipeline: [0.28, 0.92] }
const DEFAULT_WINDOW: [number, number] = [0.16, 0.84]

interface Placement {
  /** Page pixels. */
  x: number
  y: number
  width: number
  height: number
}

interface Journey {
  from: number
  to: number
  startY: number
  endY: number
  started: number
  duration: number
}

export interface SceneOptions {
  canvas: HTMLCanvasElement
  photo: HTMLImageElement
  dark: boolean
  /** Reduced motion. Nothing moves by itself and shapes swap instead of morphing. */
  still: boolean
  onStage(stage: Stage): void
  onFrame(scene: Scene): void
}

export class Scene {
  readonly pipeline = new Pipeline()
  /** Lit parts, set from the page. They ease toward these. */
  readonly lights = new Float32Array(GROUPS)
  /** Stages that darken what is not lit. */
  readonly dimmed = new Set<Stage>()
  time = 0

  private readonly renderer: THREE.WebGLRenderer
  private readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50)
  private readonly world = new THREE.Scene()
  private readonly brush = new Brush()
  private readonly strands: Strands
  private readonly badge: Badge
  private readonly eyes = new Eyes()
  private readonly pace = new Pace()
  private readonly order: Uint32Array
  private readonly shadows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]
  private readonly elements: HTMLElement[]
  private readonly matrices = STAGES.map(() => new THREE.Matrix4())
  private readonly abort = new AbortController()
  private readonly small = min(innerWidth, innerHeight) < 600

  private placements: Placement[] = []
  private growing = new Map<number, Generator<void>>()
  private width = 0
  private height = 0
  private aspect = 1

  /** The two shapes on screen, and how far the strands are between them. */
  private from = 0
  private to = 1
  private morph = 0
  private progress = 0
  private journey: Journey | null = null
  private stage: Stage | null = null

  private readonly mouse = new THREE.Vector2(-0.1, 0.1)
  private readonly tilt = new THREE.Vector2()
  private intro: number
  private last = performance.now()
  private frameId = 0

  constructor(private readonly options: SceneOptions) {
    const { canvas, photo, still } = options
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0, 0)
    this.camera.position.z = CAMERA_DISTANCE

    this.strands = new Strands(this.small ? 70_000 : 130_000, STAGES.length, this.pipeline.texture, this.brush.texture)
    this.order = shuffled(this.strands.count)
    this.badge = new Badge(this.renderer, photo, still)
    this.shadows = STAGES.map(() => shadowPlane())
    this.world.add(...this.shadows, this.strands.mesh, this.badge.group, this.eyes.group)
    if (still) this.strands.uniforms.uWind.value = 0

    this.elements = STAGES.map((stage) => document.querySelector<HTMLElement>(`[data-stage="${stage}"]`)!)
    this.intro = still || scrollY > innerHeight * 0.3 ? 1 : 0

    this.wear(options.dark)
    this.resize()
    this.progress = this.scrollProgress()
    this.listen()
    this.frame(performance.now())
  }

  wear(dark: boolean) {
    wearCoat(this.strands, dark ? 'dark' : 'light')
    for (const shadow of this.shadows) shadow.userData.strength = dark ? 0.6 : 0.24
    this.redraw()
  }

  /** Reduced motion only draws when something changed. */
  redraw() {
    if (!this.options.still || this.frameId) return
    this.frameId = requestAnimationFrame((now) => {
      this.frameId = 0
      this.frame(now)
    })
  }

  /** Scrolls to a place on the page while the strands fly straight from this shape to that one. */
  travel(stage: Stage, y: number) {
    const to = STAGES.indexOf(stage)
    if (this.options.still) {
      scrollTo({ top: y, behavior: 'instant' })
      return
    }
    const from = this.morph < 0.5 ? this.from : this.to
    const screens = abs(y - scrollY) / innerHeight
    this.journey = { from, to, startY: scrollY, endY: y, started: performance.now(), duration: clamp(900 + screens * 130, 1000, 1900) }
  }

  dispose() {
    this.abort.abort()
    cancelAnimationFrame(this.frameId)
    this.strands.dispose()
    this.renderer.dispose()
  }

  // ---- Layout

  private resize() {
    const { canvas } = this.options
    const width = document.documentElement.clientWidth
    const height = canvas.getBoundingClientRect().height
    // Phones change height while their toolbars slide. That is no reason to grow everything again.
    const sameScreen = width === this.width && abs(height - this.height) < 120
    if (!sameScreen) {
      this.width = width
      this.height = height
      this.aspect = width / height
      this.renderer.setPixelRatio(min(devicePixelRatio, this.small ? 2 : 1.5))
      this.renderer.setSize(width, height, false)
      this.camera.aspect = this.aspect
      this.camera.updateProjectionMatrix()
      this.strands.uniforms.uAspect.value = this.aspect
    }
    this.placements = this.elements.map((element) => {
      const box = element.getBoundingClientRect()
      return { x: box.left + box.width / 2, y: box.top + scrollY + box.height / 2, width: box.width, height: box.height }
    })
    if (!sameScreen) {
      this.growing.clear()
      STAGES.forEach((stage, i) => this.growing.set(i, this.growStage(stage, i)))
    }
    this.redraw()
  }

  private *growStage(stage: Stage, index: number): Generator<void> {
    const size = { ...this.sizeOf(index), aspect: this.aspect }
    const forms = SHAPES[stage](size)
    yield
    const lettered = stage === 'hero' || stage === 'contact'
    const length = this.small ? (lettered ? 0.024 : 0.034) : lettered ? 0.046 : 0.048
    yield* grow(this.strands, index, forms, length, this.order)
    if (!lettered) castShadow(this.shadows[index], forms, size.width, size.height)
  }

  private finishGrowing(index: number) {
    const generator = this.growing.get(index)
    if (!generator) return
    while (!generator.next().done);
    this.growing.delete(index)
  }

  private growAhead() {
    const deadline = performance.now() + GROW_BUDGET
    for (const [index, generator] of this.growing) {
      while (performance.now() < deadline) {
        if (generator.next().done) {
          this.growing.delete(index)
          break
        }
      }
      if (performance.now() >= deadline) return
    }
  }

  private sizeOf(index: number) {
    const unit = 2 / this.height
    return { width: this.placements[index].width * unit, height: this.placements[index].height * unit }
  }

  /** Where the middle of a stage is right now, in world units. */
  private centreOf(index: number) {
    const { x, y } = this.placements[index]
    return { x: ((x / this.width) * 2 - 1) * this.aspect, y: 1 - ((y - scrollY) / this.height) * 2 }
  }

  // ---- Input

  private listen() {
    const { signal } = this.abort
    const { canvas } = this.options
    const hero = this.elements[0].parentElement!
    // Without this a lost GPU leaves a white box over the page. three.js draws again when it comes back.
    canvas.addEventListener('webglcontextlost', () => (canvas.style.visibility = 'hidden'), { signal })
    canvas.addEventListener('webglcontextrestored', () => (canvas.style.visibility = ''), { signal })

    let pressed: { x: number; y: number } | null = null

    addEventListener('resize', () => this.resize(), { signal })
    const observer = new ResizeObserver(() => this.resize())
    observer.observe(document.body)
    signal.addEventListener('abort', () => observer.disconnect())
    addEventListener('scroll', () => this.redraw(), { signal, passive: true })

    const cancelJourney = () => (this.journey = null)
    addEventListener('wheel', cancelJourney, { signal, passive: true })
    addEventListener('touchstart', cancelJourney, { signal, passive: true })

    addEventListener(
      'pointermove',
      (event) => {
        this.point(event)
        this.badge.lookX = this.mouse.x
        if (this.badge.isHeld) this.badge.drag(this.inBadgeUnits(event))
        else if (!this.options.still) {
          const onSheet = this.weight('hero') > 0.5 || this.weight('contact') > 0.5
          this.brush.stroke(event.clientX / this.width, 1 - event.clientY / this.height, this.aspect, onSheet ? 0.15 : 0.1)
        }
        if (this.weight('hero') > 0.6) hero.classList.toggle('can-grab', this.badge.isUnder(this.mouse, this.camera))
      },
      { signal, passive: true }
    )
    document.documentElement.addEventListener('pointerleave', () => this.brush.lift(), { signal })

    const onBadge = (event: MouseEvent) => {
      this.point(event)
      return !(event.target as Element).closest('a, button') && this.badge.isUnder(this.mouse, this.camera)
    }
    hero.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType === 'touch') this.brush.lift()
        if (this.options.still || !onBadge(event)) return
        this.badge.grab(this.inBadgeUnits(event))
        pressed = { x: event.clientX, y: event.clientY }
        hero.setPointerCapture(event.pointerId)
        hero.classList.add('is-grabbing')
      },
      { signal }
    )
    // Without these the browser selects text or scrolls the page instead of pulling the badge.
    hero.addEventListener('mousedown', (event) => this.badge.isHeld && event.preventDefault(), { signal })
    hero.addEventListener('touchmove', (event) => this.badge.isHeld && event.preventDefault(), { signal, passive: false })

    const release = (event: PointerEvent) => {
      if (!this.badge.isHeld || !pressed) return
      this.badge.release()
      const clicked = event.type === 'pointerup' && hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 5
      if (clicked) this.badge.flip()
      hero.classList.remove('is-grabbing')
    }
    hero.addEventListener('pointerup', release, { signal })
    hero.addEventListener('pointercancel', release, { signal })
  }

  private point(event: MouseEvent) {
    this.mouse.set((event.clientX / this.width) * 2 - 1, 1 - (event.clientY / this.height) * 2)
  }

  private inBadgeUnits(event: MouseEvent) {
    const { position, scale } = this.badge.group
    const nearer = (CAMERA_DISTANCE - position.z) / CAMERA_DISTANCE
    const x = ((event.clientX / this.width) * 2 - 1) * this.aspect * nearer
    const y = (1 - (event.clientY / this.height) * 2) * nearer
    return new THREE.Vector3((x - position.x) / scale.x, (y - position.y) / scale.x, 0)
  }

  // ---- Every frame

  private frame(now: number) {
    const dt = min(0.05, (now - this.last) / 1000)
    const share = this.options.still || this.growing.size ? null : this.pace.frame(now - this.last)
    if (share) this.strands.thin(share)
    this.last = now
    if (!this.options.still) {
      this.time += dt
      this.frameId = requestAnimationFrame((next) => this.frame(next))
    }

    if (this.journey) this.advanceJourney(now)
    else this.followScroll(dt)
    this.finishGrowing(this.from)
    this.finishGrowing(this.to)
    this.growAhead()

    this.poseStages(dt)
    this.easeLights(dt)
    this.runPipeline(dt)
    this.hangBadge(dt)
    this.wakeOtto(dt)
    this.brush.step(dt, this.weight('hero') > 0.5 || this.weight('contact') > 0.5 ? 2.6 : 1.1)

    if (this.intro < 1) this.intro = this.weight('hero') < 0.7 ? 1 : min(1, this.intro + dt / INTRO_SECONDS)
    const { uniforms } = this.strands
    uniforms.uIntro.value = this.intro
    uniforms.uTime.value = this.time + 3
    this.options.onFrame(this)
    this.renderer.render(this.world, this.camera)
  }

  /** The scroll position as a number of stages, with the strands resting around each whole one. */
  private scrollProgress() {
    const middle = scrollY + this.height / 2
    let i = 0
    while (i < STAGES.length - 2 && middle > this.placements[i + 1].y) i++
    const gone = this.scrollWhenGone(i)
    if (gone !== null && !this.options.still) return i + smooth((middle - gone) / (this.placements[i + 1].y - gone), 0, 0.8)
    const between = clamp((middle - this.placements[i].y) / (this.placements[i + 1].y - this.placements[i].y), 0, 1)
    if (this.options.still) return i + Math.round(between)
    return i + smooth(between, ...(FLIGHT_WINDOW[STAGES[i]] ?? DEFAULT_WINDOW))
  }

  /**
   * Some stages are so far apart that one leaves the screen before the next arrives, with only text between them.
   * For those this is the scroll position where the first is out of sight, so the strands never cross the text.
   */
  private scrollWhenGone(i: number) {
    const reach = (index: number) => (this.sizeOf(index).height * this.height) / 4 + 60
    const gone = this.placements[i].y + this.height / 2 + reach(i)
    const nextArrives = this.placements[i + 1].y - this.height / 2 - reach(i + 1)
    return gone < nextArrives ? gone : null
  }

  private followScroll(dt: number) {
    const target = this.scrollProgress()
    if (this.options.still) this.progress = target
    else {
      if (abs(target - this.progress) > 1.2) this.progress = target - Math.sign(target - this.progress)
      this.progress += (target - this.progress) * (1 - exp(-dt * 10))
      if (abs(target - this.progress) < 1e-4) this.progress = target
    }
    this.from = min(STAGES.length - 2, floor(this.progress))
    this.to = this.from + 1
    this.morph = this.progress - this.from
  }

  private advanceJourney(now: number) {
    const { from, to, startY, endY, started, duration } = this.journey!
    const elapsed = clamp((now - started) / duration, 0, 1)
    const eased = easeInOut(elapsed)
    scrollTo({ top: startY + (endY - startY) * eased, behavior: 'instant' })
    this.from = from
    this.to = to
    this.morph = from === to ? 0 : smooth(elapsed, 0.08, 0.92)
    if (elapsed < 1) return
    this.journey = null
    this.progress = to
  }

  /** How much of what is on screen belongs to a stage. */
  weight(stage: Stage) {
    const index = STAGES.indexOf(stage)
    if (index === this.to) return this.from === this.to ? 1 : this.morph
    return index === this.from ? 1 - this.morph : 0
  }

  private poseStages(dt: number) {
    const { uniforms } = this.strands
    const follow = 1 - exp(-dt * 5)
    this.tilt.x += (this.mouse.x - this.tilt.x) * follow
    this.tilt.y += (this.mouse.y - this.tilt.y) * follow

    for (const index of new Set([this.from, this.to])) {
      const stage = STAGES[index]
      const pose = POSE[stage]
      const gone = index === this.from && !this.journey ? this.scrollWhenGone(index) : null
      // Out of sight, the old shape waits where the next one is, and turns into it there.
      const centre = this.centreOf(gone !== null && scrollY + this.height / 2 > gone ? this.to : index)
      // On a long journey the two shapes are far apart. Keep them near, so the strands stay on screen.
      if (this.journey) centre.y = clamp(centre.y, -1.5, 1.5)
      if (stage === 'otto') centre.y += this.eyes.hop(this.time)
      const lean = pose && !this.options.still ? 1 : 0
      const [x, y, z] = pose ?? [0, 0, 0]
      this.matrices[index].makeRotationFromEuler(new THREE.Euler(x - this.tilt.y * 0.22 * lean, y + this.tilt.x * 0.3 * lean, z))
      this.matrices[index].setPosition(centre.x, centre.y, 0)
    }
    uniforms.uFromMatrix.value.copy(this.matrices[this.from])
    uniforms.uToMatrix.value.copy(this.matrices[this.to])
    this.strands.show(this.from, this.to, this.morph)

    STAGES.forEach((stage, i) => {
      const shadow = this.shadows[i]
      const shown = smooth(this.weight(stage), 0.62, 1)
      shadow.visible = shown > 0 && Boolean(shadow.material.map)
      if (!shadow.visible) return
      shadow.quaternion.setFromRotationMatrix(this.matrices[i])
      shadow.position.setFromMatrixPosition(this.matrices[i]).add(new THREE.Vector3(0.04, -0.09, -0.12))
      shadow.material.opacity = shown * shadow.userData.strength
    })

    const stage = STAGES[this.journey ? this.journey.to : this.morph < 0.5 ? this.from : this.to]
    if (stage !== this.stage) {
      this.stage = stage
      this.options.onStage(stage)
    }
  }

  private easeLights(dt: number) {
    const { uGroups, uDim } = this.strands.uniforms
    const rate = this.options.still ? 1 : 1 - exp(-dt * 9)
    const hovered = this.hoveredBall()
    for (let group = 0; group < GROUPS; group++) {
      let target = this.lights[group]
      if (group === hovered) target = max(target, 0.6)
      uGroups.value[group] += (target - uGroups.value[group]) * rate
    }
    const dim = STAGES.reduce((sum, stage) => sum + (this.dimmed.has(stage) ? smooth(this.weight(stage), 0.5, 0.95) : 0), 0)
    uDim.value += (min(1, dim) - uDim.value) * rate
  }

  private hoveredBall() {
    if (this.weight('ask') < 0.9) return -1
    const index = STAGES.indexOf('ask')
    const centre = this.centreOf(index)
    const { width, height } = this.sizeOf(index)
    const ball = askBalls(width, height).findIndex(
      ({ x, y, radius }) => hypot(this.mouse.x * this.aspect - centre.x - x, this.mouse.y - centre.y - y) < radius * 1.1
    )
    return ball < 0 ? -1 : GROUP.ask + ball
  }

  private runPipeline(dt: number) {
    const { uFlowOn, uFlowRect, uCut } = this.strands.uniforms
    const shown = this.weight('pipeline')
    uFlowOn.value = smooth(shown, 0.35, 0.95)
    if (shown < 0.05 && !this.pipeline.cut) return
    const index = STAGES.indexOf('pipeline')
    const centre = this.centreOf(index)
    const { width, height } = this.sizeOf(index)
    uFlowRect.value.set(centre.x, centre.y, width, height)
    this.pipeline.step(this.options.still ? 0 : dt, this.time)
    uCut.value = this.options.still ? Number(this.pipeline.cut) : this.pipeline.cutAmount
  }

  private hangBadge(dt: number) {
    const { uCard } = this.strands.uniforms
    const { group } = this.badge
    group.visible = scrollY < this.height * 1.1
    if (!group.visible) {
      uCard.value.z = 0
      return
    }
    const tall = this.aspect < 0.8
    const scale = tall ? 0.14 : 0.2
    group.scale.setScalar(scale)
    group.position.set(this.aspect * (tall ? 0.4 : 0.34), (tall ? 1.09 : 1.18) + (scrollY / this.height) * 2, BADGE_HEIGHT)
    if (!this.options.still) this.badge.step(dt)
    const nearer = CAMERA_DISTANCE / (CAMERA_DISTANCE - BADGE_HEIGHT)
    const { x, y } = this.badge.position
    uCard.value.set(
      (group.position.x + x * scale) * nearer + 0.03,
      (group.position.y + y * scale) * nearer - 0.05,
      this.weight('hero') * 0.9,
      scale * 1.95
    )
  }

  private wakeOtto(dt: number) {
    const index = STAGES.indexOf('otto')
    const { x, y } = this.centreOf(index)
    const { width, height } = this.sizeOf(index)
    this.eyes.update({
      x,
      y,
      size: ottoSize(width, height),
      shown: smooth(this.weight('otto'), 0.72, 0.98),
      mouse: { x: this.mouse.x * this.aspect, y: this.mouse.y },
      time: this.time,
      dt,
      still: this.options.still,
    })
  }
}

function shadowPlane() {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false })
  )
  plane.renderOrder = -1
  plane.visible = false
  return plane
}

const SHADOW_PADDING = 0.3
const SHADOW_PIXELS = 150

function castShadow(plane: ReturnType<typeof shadowPlane>, forms: Form[], width: number, height: number) {
  const sheet = () => {
    const canvas = document.createElement('canvas')
    canvas.width = (width + SHADOW_PADDING * 2) * SHADOW_PIXELS
    canvas.height = (height + SHADOW_PADDING * 2) * SHADOW_PIXELS
    return { canvas, context: canvas.getContext('2d')! }
  }
  const sharp = sheet()
  sharp.context.setTransform(SHADOW_PIXELS, 0, 0, -SHADOW_PIXELS, sharp.canvas.width / 2, sharp.canvas.height / 2)
  for (const form of forms) form.shadow?.(sharp.context)
  // Blur the finished picture once. A filter set while drawing blurs every single shape, and thousands of them kill the GPU.
  const { canvas, context } = sheet()
  // Safari ignores a canvas filter, so the blur comes from the shadow of a picture that itself falls outside the sheet.
  context.shadowColor = '#000'
  context.shadowBlur = SHADOW_PIXELS * 0.055 * 2
  context.shadowOffsetX = canvas.width
  context.drawImage(sharp.canvas, -canvas.width, 0)
  plane.material.map?.dispose()
  plane.material.map = new THREE.CanvasTexture(canvas)
  plane.material.needsUpdate = true
  plane.scale.set(width + SHADOW_PADDING * 2, height + SHADOW_PADDING * 2, 1)
}
