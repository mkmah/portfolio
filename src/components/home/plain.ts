import type { Scene } from '~/fur/scene'
import { Pipeline } from '~/fur/pipeline'
import { GROUPS } from '~/fur/shader'
import { STAGES, type Stage } from '~/fur/shapes'

/** What the page needs from the coat. */
export type Coat = Pick<Scene, 'lights' | 'dimmed' | 'pipeline' | 'time' | 'redraw' | 'travel' | 'wear' | 'dispose'>

interface Options {
  still: boolean
  onStage(stage: Stage): void
  onFrame(coat: Coat): void
}

export function hasWebGL() {
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return Boolean(gl)
}

/** Keeps the page working where WebGL is off. The styles under `data-coat='none'` draw simple shapes instead of fur. */
export function plainCoat({ still, onStage, onFrame }: Options): Coat {
  let frame = 0
  let last = performance.now()
  const coat = {
    lights: new Float32Array(GROUPS),
    dimmed: new Set<Stage>(),
    pipeline: new Pipeline(),
    time: 0,
    redraw() {},
    wear() {},
    travel(_stage: Stage, y: number) {
      scrollTo({ top: y, behavior: still ? 'instant' : 'smooth' })
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
    },
  }

  // Some stages are hidden here, so watch the sections around them.
  const sections = new Map(STAGES.map((stage) => [document.querySelector(`[data-stage="${stage}"]`)!.closest('section')!, stage]))
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) onStage(sections.get(entry.target as HTMLElement)!)
    },
    { rootMargin: '-49% 0px -49% 0px' }
  )
  for (const section of sections.keys()) observer.observe(section)

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    coat.time += dt
    coat.pipeline.step(dt, coat.time)
    onFrame(coat)
    frame = requestAnimationFrame(tick)
  }
  if (still) onFrame(coat)
  else frame = requestAnimationFrame(tick)
  return coat
}
