import { packGroup, PART, STRIDE, type Coat, type Vec3 } from './strands'
import { TONE } from './coats'
import type { Mark } from './marks'

/** The soft building blocks every shape is made of. Sizes are in world units, where the screen is 2 tall. */

interface Look {
  tone?: number
  /** Strand length against the shape's base length. */
  length?: number
  width?: number
  group?: number
  /** Lifts the form toward the viewer. */
  z?: number
  /** More or fewer strands than its area asks for. */
  density?: number
}

interface Spot {
  root: Vec3
  normal: Vec3
  comb: Vec3
  tone?: number
  length?: number
}

export interface Form extends Look {
  area: number
  /** Turns two even numbers from 0 to 1 into a place on the surface. */
  at(u: number, v: number, random: () => number): Spot
  shadow?(context: CanvasRenderingContext2D): void
  /** Gives this form exactly this many strands, in a grid of `columns`. */
  exactly?: { strands: number; columns: number }
}

const { sin, cos, sqrt, PI, hypot, min, max, abs, floor } = Math

const unit = ([x, y, z]: Vec3): Vec3 => {
  const length = hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

/** Lays a comb direction flat on a surface. */
const along = ([nx, ny, nz]: Vec3, x: number, y: number, amount: number): Vec3 => {
  const into = nx * x + ny * y
  return [(x - nx * into) * amount, (y - ny * into) * amount, -nz * into * amount]
}

export function ball(x: number, y: number, radius: number, look: Look = {}): Form {
  return {
    area: 2 * PI * radius * radius,
    ...look,
    at(u, v) {
      const depth = 1 - u * 1.05
      const ring = sqrt(max(0, 1 - depth * depth))
      const normal: Vec3 = [ring * cos(v * 2 * PI), ring * sin(v * 2 * PI), depth]
      return {
        root: [x + normal[0] * radius, y + normal[1] * radius, (look.z ?? 0) + normal[2] * radius * 0.9],
        normal,
        comb: along(normal, sin(1.1 * depth) * 0.9, -1, 0.75),
      }
    },
    shadow(context) {
      context.beginPath()
      context.arc(x, y, radius, 0, 2 * PI)
      context.fill()
    },
  }
}

interface SlabShape {
  width: number
  height: number
  corner: number
  depth: number
  /** How far in from the edge the surface keeps curving. */
  rim?: number
  /** The way it is combed, in radians. */
  combed?: number
}

/** A cushion with rounded corners. */
export function slab(x: number, y: number, shape: SlabShape, look: Look = {}): Form {
  const { width, height, depth, combed = -1.35 } = shape
  const corner = min(shape.corner, width / 2, height / 2)
  const rim = min(shape.rim ?? corner, width / 2, height / 2)
  const inside = (px: number, py: number) => {
    const qx = abs(px) - width / 2 + corner
    const qy = abs(py) - height / 2 + corner
    return corner - hypot(max(qx, 0), max(qy, 0)) - min(max(qx, qy), 0)
  }
  return {
    area: width * height * 1.12,
    ...look,
    at(u, v, random) {
      let px = (u - 0.5) * width
      let py = (v - 0.5) * height
      for (let tries = 0; inside(px, py) < 0 && tries < 8; tries++) {
        px = (random() - 0.5) * width
        py = (random() - 0.5) * height
      }
      const edge = min(1, max(inside(px, py), 1e-4) / rim)
      const lift = sqrt(1 - (1 - edge) ** 2)
      const e = 1e-3
      const gx = inside(px + e, py) - inside(px - e, py)
      const gy = inside(px, py + e) - inside(px, py - e)
      const slope = edge < 1 ? ((depth / rim) * (1 - edge)) / max(0.14, lift) / (hypot(gx, gy) || 1) : 0
      const normal = unit([-gx * slope, -gy * slope, 1])
      const angle = combed + 0.3 * sin(px * 5 + py * 4)
      return {
        root: [x + px, y + py, (look.z ?? 0) + depth * lift],
        normal,
        comb: along(normal, cos(angle), sin(angle), 0.85),
      }
    },
    shadow(context) {
      context.beginPath()
      context.roundRect(x - width / 2, y - height / 2, width, height, corner)
      context.fill()
    },
  }
}

export function tube(path: (t: number) => [number, number], length: number, radius: number, look: Look = {}): Form {
  return {
    area: length * radius * PI,
    ...look,
    at(u, v) {
      const [x, y] = path(u)
      const [nextX, nextY] = path(u + 0.002)
      const [tx, ty] = unit([nextX - x, nextY - y, 0])
      const around = (v - 0.5) * PI * 1.1
      const normal: Vec3 = [-ty * sin(around), tx * sin(around), cos(around)]
      return {
        root: [x + normal[0] * radius, y + normal[1] * radius, (look.z ?? 0) + normal[2] * radius],
        normal,
        comb: [tx * 0.85, ty * 0.85, 0],
      }
    },
    shadow(context) {
      context.lineWidth = radius * 2
      context.beginPath()
      for (let i = 0; i <= 60; i++) context.lineTo(...path(i / 60))
      context.stroke()
    },
  }
}

export const FUR_FONT = '800 100px Outfit'
const fontAt = (size: number) => FUR_FONT.replace('100px', `${size}px`)

interface Lettering {
  text: string
  /** The box the text has to fit, centred on `x`, with its baseline or middle at `y`. */
  x: number
  y: number
  width: number
  height: number
  align?: 'left' | 'center'
  /** Extra room between letters, in ems. */
  spacing?: number
}

/** Draws text to a mask and returns how solid it is at any place, from 0 to 1. */
function letterMask(
  sheetWidth: number,
  sheetHeight: number,
  pixelsPerUnit: number,
  { text, x, y, width, height, align = 'center', spacing = -0.02 }: Lettering
) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.ceil(sheetWidth * pixelsPerUnit))
  const h = (canvas.height = Math.ceil(sheetHeight * pixelsPerUnit))
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const lines = text.split('\n')
  context.font = fontAt(100)
  context.letterSpacing = `${100 * spacing}px`
  const widest = max(...lines.map((line) => context.measureText(line).width))
  const size = 100 * min((width * pixelsPerUnit) / widest, (height * pixelsPerUnit) / (lines.length * 84))
  context.font = fontAt(size)
  context.letterSpacing = `${spacing * size}px`
  context.textAlign = align
  context.textBaseline = 'middle'
  context.filter = `blur(${max(1, size * 0.008)}px)`
  const originX = w / 2 + x * pixelsPerUnit
  lines.forEach((line, i) => {
    context.fillText(line, originX, h / 2 - y * pixelsPerUnit + (i - (lines.length - 1) / 2) * size * 0.84)
  })
  const { data } = context.getImageData(0, 0, w, h)
  const solid = (column: number, row: number) => data[(row * w + column) * 4 + 3] / 255
  const at = (px: number, py: number) => {
    const column = max(0, min(w - 1, floor((px / sheetWidth + 0.5) * w)))
    const row = max(0, min(h - 1, floor((0.5 - py / sheetHeight) * h)))
    return solid(column, row)
  }
  return { at, solid, canvas, width: w, height: h }
}

const slopeOf = (solid: (x: number, y: number) => number, x: number, y: number, reach: number, steepness: number) =>
  unit([-(solid(x + reach, y) - solid(x - reach, y)) * steepness, -(solid(x, y + reach) - solid(x, y - reach)) * steepness, 1])

/**
 * A whole screen of coat with a word standing out of it. The word is grown `density` times as thick as the rest,
 * because that is where people look, and the coat around it gets wider strands to stay closed.
 */
export function letteredCoat(
  width: number,
  height: number,
  lettering: Lettering,
  word: { density: number; length?: number },
  look: Look = {}
): Form[] {
  const mask = letterMask(width, height, 900 / height, lettering)
  const cells: number[] = []
  for (let row = 0; row < mask.height; row++) {
    for (let column = 0; column < mask.width; column++) if (mask.solid(column, row) > 0.5) cells.push(row * mask.width + column)
  }
  const cover = cells.length / (mask.width * mask.height)
  const place = (x: number, y: number) => {
    const letter = mask.at(x, y)
    const wander = sin(x * 1.7 + y * 2.3) + 0.5 * sin(x * 3.9 - y * 2.7)
    const angle = letter > 0.5 ? 0.75 : -1.25 + wander * 0.35
    return {
      root: [x, y, letter * 0.05] as Vec3,
      normal: slopeOf(mask.at, x, y, 0.009, 0.95),
      comb: [cos(angle) * 0.82, sin(angle) * 0.82, 0] as Vec3,
      tone: letter * TONE.silk,
      length: letter > 0.5 ? 1.12 * (word.length ?? 1) : 1,
    }
  }
  return [
    {
      area: width * height * (1 - cover),
      ...look,
      width: sqrt(word.density),
      at(u, v, random) {
        let x = (u - 0.5) * width
        let y = (v - 0.5) * height
        for (let tries = 0; mask.at(x, y) > 0.5 && tries < 8; tries++) {
          x = (random() - 0.5) * width
          y = (random() - 0.5) * height
        }
        return place(x, y)
      },
    },
    {
      area: width * height * cover,
      ...look,
      density: word.density,
      at(u, _v, random) {
        const cell = cells[min(cells.length - 1, floor(u * cells.length))]
        const x = (((cell % mask.width) + random()) / mask.width - 0.5) * width
        const y = (0.5 - (floor(cell / mask.width) + random()) / mask.height) * height
        return place(x, y)
      },
    },
  ]
}

/** Fur letters on their own. */
export function letters(lettering: Lettering, depth: number, look: Look = {}): Form {
  const { width, height, x, y } = lettering
  const sheetWidth = width * 1.1
  const sheetHeight = height * 1.5
  const left = lettering.align === 'left'
  const centreX = left ? x + width / 2 : x
  const scale = 500 / max(sheetWidth, sheetHeight)
  const mask = letterMask(sheetWidth, sheetHeight, scale, { ...lettering, x: left ? -width / 2 : 0, y: 0 })
  const cells: [number, number][] = []
  for (let row = 0; row < mask.height; row++) {
    for (let column = 0; column < mask.width; column++) {
      const px = ((column + 0.5) / mask.width - 0.5) * sheetWidth
      const py = (0.5 - (row + 0.5) / mask.height) * sheetHeight
      if (mask.at(px, py) > 0.4) cells.push([px, py])
    }
  }
  const cell = 1 / scale
  return {
    area: cells.length * cell * cell,
    ...look,
    at(u, _v, random) {
      const [cx, cy] = cells[min(cells.length - 1, floor(u * cells.length))]
      const px = cx + (random() - 0.5) * cell
      const py = cy + (random() - 0.5) * cell
      return {
        root: [centreX + px, y + py, (look.z ?? 0) + mask.at(px, py) * depth],
        normal: slopeOf(mask.at, px, py, height * 0.02, 0.9),
        comb: [cos(0.75) * 0.8, sin(0.75) * 0.8, 0],
      }
    },
    shadow(context) {
      context.save()
      context.translate(centreX, y)
      context.scale(1, -1)
      context.drawImage(mask.canvas, -sheetWidth / 2, -sheetHeight / 2, sheetWidth, sheetHeight)
      context.restore()
    },
  }
}

interface Place {
  x: number
  y: number
  width: number
  height: number
}

/** A logo as a cushion. It swells toward the middle of every stroke. A tone in `look` replaces its own colours. */
export function mark({ box, parts }: Mark, { x: left, y: low, width, height }: Place, depth: number, look: Look = {}): Form {
  const scale = min(width / box[0], height / box[1])
  const pixels = 420 / max(...box)
  const pad = 24
  const w = Math.ceil(box[0] * pixels) + pad * 2
  const h = Math.ceil(box[1] * pixels) + pad * 2
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const tones = new Int8Array(w * h).fill(-1)
  for (const [outline, tone] of parts) {
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, w, h)
    context.setTransform(pixels, 0, 0, pixels, pad, pad)
    context.fill(new Path2D(outline))
    const { data } = context.getImageData(0, 0, w, h)
    for (let i = 0; i < tones.length; i++) if (data[i * 4 + 3] > 127) tones[i] = tone
  }
  let swell = Float32Array.from(tones, (tone) => Number(tone >= 0))
  for (let pass = 0; pass < 2; pass++) swell = blur(blur(swell, w, h, 1, 7), w, h, w, 7)
  const unitsPerPixel = scale / pixels
  const lift = (i: number) => depth * sqrt(min(1, max(0, (swell[i] - 0.35) / 0.65)))
  const cells: number[] = []
  tones.forEach((tone, i) => tone >= 0 && cells.push(i))
  return {
    area: cells.length * unitsPerPixel * unitsPerPixel,
    ...look,
    at(u, _v, random) {
      const i = cells[min(cells.length - 1, floor(u * cells.length))]
      const x = ((i % w) + random() - w / 2) * unitsPerPixel
      const y = (h / 2 - floor(i / w) - random()) * unitsPerPixel
      const reach = 3
      const slope = (step: number) => (lift(i + step * reach) - lift(i - step * reach)) / (2 * reach * unitsPerPixel)
      const normal = unit([-slope(1), slope(w), 1])
      const angle = -1.1 + 0.4 * sin(x * 5 + y * 4)
      return {
        root: [left + x, low + y, (look.z ?? 0) + lift(i)],
        normal,
        comb: along(normal, cos(angle), sin(angle), 0.85),
        tone: look.tone ?? tones[i],
      }
    },
    shadow(target) {
      target.save()
      target.translate(left, low)
      target.scale(scale, -scale)
      target.translate(-box[0] / 2, -box[1] / 2)
      for (const [outline] of parts) target.fill(new Path2D(outline))
      target.restore()
    },
  }
}

/** Averages each value with its neighbours along one direction. Safari has no canvas blur. */
function blur(values: Float32Array, width: number, height: number, step: number, reach: number) {
  const out = new Float32Array(values.length)
  const [lines, count, nextLine] = step === 1 ? [height, width, width] : [width, height, 1]
  for (let line = 0; line < lines; line++) {
    let sum = 0
    for (let i = -reach; i < count; i++) {
      const start = line * nextLine
      if (i + reach < count) sum += values[start + (i + reach) * step]
      if (i - reach - 1 >= 0) sum -= values[start + (i - reach - 1) * step]
      if (i >= 0) out[start + i * step] = sum / (2 * reach + 1)
    }
  }
  return out
}

const PAUSE_EVERY = 2000

/** An even mix, so drawing only the first strands thins every shape evenly. */
export function shuffled(count: number) {
  const random = seeded(7)
  const order = Uint32Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = floor(random() * (i + 1))
    const held = order[i]
    order[i] = order[j]
    order[j] = held
  }
  return order
}

function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/**
 * Hands every strand a place on the forms, in proportion to their area, and returns how far apart they stand.
 * It is slow for a single frame, so it pauses often and lets the caller decide when to go on.
 */
export function* grow(coat: Coat, seed: number, forms: Form[], length: number, order: Uint32Array): Generator<void, number> {
  const random = seeded(seed + 11)
  const place = (form: Form, index: number, u: number, v: number) => {
    const spot = form.at(u, v, random)
    const at = index * STRIDE
    coat.set(spot.root, at + PART.root)
    coat[at + PART.length] = length * (form.length ?? 1) * (spot.length ?? 1) * (0.8 + 0.4 * random())
    coat.set(spot.normal, at + PART.normal)
    coat[at + PART.tone] = spot.tone ?? form.tone ?? TONE.silk
    coat.set(spot.comb, at + PART.comb)
    coat[at + PART.group] = packGroup(form.group ?? -1, form.width ?? 1)
  }

  let taken = 0
  for (const form of forms) {
    if (!form.exactly) continue
    const { strands: count, columns } = form.exactly
    const rows = count / columns
    for (let i = 0; i < count; i++) place(form, taken + i, ((i % columns) + 0.5) / columns, (floor(i / columns) + 0.5) / rows)
    taken += count
  }

  const free = order.filter((index) => index >= taken)
  const shared = forms.filter((form) => !form.exactly)
  const weight = (form: Form) => form.area * (form.density ?? 1)
  const total = shared.reduce((sum, form) => sum + weight(form), 0)
  let weighed = 0
  let next = 0
  for (const form of shared) {
    weighed += weight(form)
    const end = form === shared[shared.length - 1] ? free.length : floor((free.length * weighed) / total)
    // An R2 sequence covers a surface evenly without looking like a grid.
    for (let i = 1; next < end; i++, next++) {
      place(form, free[next], (i * 0.7548776662 + 0.5) % 1, (i * 0.569840291 + 0.5) % 1)
      if (i % PAUSE_EVERY === 0) yield
    }
  }

  return sqrt(total / free.length)
}
