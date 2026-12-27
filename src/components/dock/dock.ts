/** Draws the dock's marker, a small pill of fur that slides, leans and stretches between links. */
import { switchTheme } from './theme'

const STRANDS = 7000
const SEGMENTS = 3
/** The canvas reaches this far past the dock, so hair can stick out. */
const BLEED = 14
const STIFFNESS = 190
const DAMPING = 21

const vertexShader = /* glsl */ `#version 300 es
precision highp float;
in vec2 corner; // side of the ribbon, distance from root to tip
uniform vec2 uCanvas, uCentre, uSize;
uniform float uLean, uShown, uTime;
uniform vec3 uRoot, uTip, uWarm;
out vec3 vColor;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = float(gl_InstanceID);
  vec2 even = fract(vec2(.7548776662, .5698402910) * (id + 1.));
  float r1 = hash(id + .3), r2 = hash(id * 1.3 + 4.);
  float radius = uSize.y * .5;
  vec2 at = (even - .5) * uSize;
  // Pull the corners in to a pill.
  float straight = uSize.x * .5 - radius;
  float past = max(0., abs(at.x) - straight);
  at.y *= sqrt(max(0., 1. - (past * past) / (radius * radius)));
  vec2 out_ = vec2(sign(at.x) * past, at.y) / radius;
  float edge = clamp(length(out_), 0., 1.);
  float wave = sin(at.x * .05 + uTime * 1.6) * .16;
  vec2 comb = vec2(.35 + wave + uLean, .85) * (1. - abs(uLean) * .25) + out_ * edge * .9 + (vec2(r1, r2) - .5) * .5;
  float len = (6.5 + r2 * 3.) * uShown * (1. + abs(uLean) * .5);
  float v = corner.y;
  vec2 along = normalize(comb);
  vec2 point = uCentre + at * uShown + comb * len * v + vec2(-along.y, along.x) * corner.x * .8 * (1. - .7 * v);
  gl_Position = vec4(point / uCanvas * 2. * vec2(1., -1.) + vec2(-1., 1.), 0., 1.);
  vec3 color = mix(uRoot, uTip, v * (.75 + .5 * r1));
  float light = .82 + .3 * dot(along, normalize(vec2(-.4, -.8))) * -1.;
  vColor = mix(color * light, uWarm, clamp(abs(uLean) * .9 - .1, 0., 1.) * v);
}`

const fragmentShader = /* glsl */ `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 color;
void main() { color = vec4(vColor, 1.); }`

const LOOKS = {
  // The marker takes the page's ink, so the link on it can take the page's background.
  light: { root: [0.02, 0.02, 0.03], tip: [0.13, 0.13, 0.16], warm: [1, 0.37, 0.18] },
  dark: { root: [0.72, 0.68, 0.62], tip: [1, 0.98, 0.94], warm: [1, 0.58, 0.25] },
}

interface Spring {
  value: number
  speed: number
}

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'The dock shader did not link')
  return program
}

export function mountDock(dock: HTMLElement) {
  const abort = new AbortController()
  const { signal } = abort
  const canvas = dock.querySelector('canvas')!
  const links = [...dock.querySelectorAll('a')]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let wake = () => {}

  const themeButton = dock.querySelector('button')!
  themeButton.addEventListener('click', () => switchTheme(themeButton), { signal })

  // The home page says which chapter is on screen.
  document.addEventListener(
    'chapter',
    (event) => {
      const { section } = (event as CustomEvent<{ section: string | null }>).detail
      for (const link of links) {
        if (link.dataset.section === section) link.setAttribute('aria-current', 'true')
        else link.removeAttribute('aria-current')
      }
      if (section) document.body.dataset.section = section
      else delete document.body.dataset.section
      wake()
    },
    { signal }
  )

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false })
  if (!gl) {
    dock.dataset.plain = ''
    return () => abort.abort()
  }

  const program = compile(gl)
  gl.useProgram(program)
  const strip = Array.from({ length: SEGMENTS + 1 }, (_, i) => [-1, i / SEGMENTS, 1, i / SEGMENTS]).flat()
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const at = { canvas: uniform('uCanvas'), centre: uniform('uCentre'), size: uniform('uSize'), lean: uniform('uLean'), shown: uniform('uShown'), time: uniform('uTime'), root: uniform('uRoot'), tip: uniform('uTip'), warm: uniform('uWarm') } // prettier-ignore

  const x: Spring = { value: 0, speed: 0 }
  const width: Spring = { value: 0, speed: 0 }
  const shown: Spring = { value: 0, speed: 0 }
  let frame = 0
  let last = 0

  const current = () => links.find((link) => link.hasAttribute('aria-current'))

  const spring = (state: Spring, target: number, dt: number) => {
    state.speed += ((target - state.value) * STIFFNESS - state.speed * DAMPING) * dt
    state.value += state.speed * dt
    return Math.abs(target - state.value) > 0.05 || Math.abs(state.speed) > 0.5
  }

  const draw = (now: number) => {
    const dt = Math.min(0.03, (now - last) / 1000)
    last = now
    const link = current()
    let moving = false
    if (link) {
      const centre = link.offsetLeft + link.offsetWidth / 2
      if (still || shown.value < 0.02) {
        x.value = centre
        width.value = link.offsetWidth
      }
      moving = spring(x, centre, dt) || moving
      moving = spring(width, link.offsetWidth, dt) || moving
    }
    const goal = link ? 1 : 0
    if (still) shown.value = goal
    else moving = spring(shown, goal, dt) || Math.abs(goal - shown.value) > 0.002 || moving

    gl.clear(gl.COLOR_BUFFER_BIT)
    if (shown.value > 0.01) {
      gl.uniform2f(at.centre, x.value + BLEED, dock.offsetHeight / 2 + BLEED - 4)
      gl.uniform2f(at.size, width.value - (dock.offsetWidth < 420 ? 20 : 12), dock.offsetHeight - 21)
      gl.uniform1f(at.lean, Math.max(-1.2, Math.min(1.2, -x.speed / 700)))
      gl.uniform1f(at.shown, Math.max(0, Math.min(1.1, shown.value)))
      gl.uniform1f(at.time, now / 1000)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip.length / 2, STRANDS)
    }
    frame = moving && !still ? requestAnimationFrame(draw) : 0
  }
  wake = () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(draw)
  }

  const fit = () => {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = (dock.offsetWidth + BLEED * 2) * ratio
    canvas.height = (dock.offsetHeight + BLEED * 2) * ratio
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(at.canvas, dock.offsetWidth + BLEED * 2, dock.offsetHeight + BLEED * 2)
    wake()
  }
  const wear = () => {
    const look = document.documentElement.classList.contains('dark') ? LOOKS.dark : LOOKS.light
    gl.uniform3fv(at.root, look.root)
    gl.uniform3fv(at.tip, look.tip)
    gl.uniform3fv(at.warm, look.warm)
    wake()
  }

  const theme = new MutationObserver(wear)
  theme.observe(document.documentElement, { attributeFilter: ['class'] })
  // Fonts and styles can still change the links after a page swap.
  const size = new ResizeObserver(fit)
  size.observe(dock)
  fit()
  wear()

  return () => {
    abort.abort()
    theme.disconnect()
    size.disconnect()
    cancelAnimationFrame(frame)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
