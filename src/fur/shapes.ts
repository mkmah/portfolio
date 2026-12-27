import { PIPELINE, SKILLS } from '~/data/profile'
import { TONE } from './coats'
import { ball, letteredCoat, letters, mark, slab, tube, type Form } from './forms'
import { MARKS, type Mark } from './marks'
import { CLOUD_START, FIELD_END } from './pipeline'
import { RISE_FROM } from './shader'
import { PART, type Coat } from './strands'

const { sin, cos, min, PI } = Math

export const STAGES = [
  'hero',
  'cursor',
  'screen',
  'layers',
  'pipeline',
  'team',
  'mind',
  'otto',
  'lumen',
  'cardwatch',
  'skills',
  'contact',
] as const
export type Stage = (typeof STAGES)[number]

/** Parts light up through their own groups. */
export const GROUP = { lumen: RISE_FROM, skill: RISE_FROM + 8, blink: RISE_FROM + 16 }

export type Point = [x: number, y: number, z: number]

export interface Size {
  /** World units. */
  width: number
  height: number
  /** Screen width over height. */
  aspect: number
}

const isTall = (size: Size) => size.aspect < 0.8

// ---- The career

function cursor({ width, height }: Size): Form[] {
  const u = min(width, height * 1.2)
  return [
    letters({ text: '>', x: -u * 0.2, y: 0, width: u * 0.42, height: u * 0.5 }, 0.09, { tone: TONE.coral, length: 0.75, density: 1.4 }),
    slab(
      u * 0.2,
      -u * 0.02,
      { width: u * 0.2, height: u * 0.44, corner: u * 0.05, depth: 0.1 },
      { tone: TONE.cream, length: 0.8, group: GROUP.blink }
    ),
  ]
}

/** A small web app, felted. */
function page(w: number, z: number): Form[] {
  const h = w * PAGE_SHAPE
  const on = z + 0.05
  const bar = (x: number, tall: number, tone: number) =>
    slab(
      x * w,
      (-0.34 + tall / 2) * h,
      { width: w * 0.105, height: h * tall, corner: w * 0.03, depth: 0.04 },
      { z: on, tone, length: 0.36 }
    )
  const line = (y: number, length: number) =>
    slab(
      (-0.41 + length / 2) * w,
      y * h,
      { width: w * length, height: h * 0.05, corner: 1, depth: 0.02, combed: 0 },
      { z: on, tone: TONE.ink, length: 0.26, density: 1.6 }
    )
  return [
    slab(0, 0, { width: w, height: h, corner: w * 0.085, depth: 0.06 }, { z, tone: TONE.cream, length: 0.45 }),
    ...[TONE.coral, TONE.mint, TONE.moss].map((tone, i) =>
      ball((-0.39 + i * 0.07) * w, 0.37 * h, w * 0.024, { z: on, tone, length: 0.26, density: 1.6 })
    ),
    line(0.2, 0.36),
    line(0.1, 0.28),
    line(0, 0.32),
    slab(
      -0.22 * w,
      -0.24 * h,
      { width: w * 0.38, height: h * 0.2, corner: w * 0.05, depth: 0.05 },
      { z: on, tone: TONE.moss, length: 0.4 }
    ),
    bar(0.09, 0.28, TONE.moss),
    bar(0.22, 0.44, TONE.mint),
    bar(0.35, 0.62, TONE.coral),
  ]
}
/** Height of the page against its width. */
const PAGE_SHAPE = 0.8

const layerWidth = ({ width, height }: Size) => min(width * 0.48, height * 0.62)
/** Distance between two layers, against their width. */
const LAYER_GAP = 0.72

/** The page in front, the services it calls, and ten apps in containers. */
function layers(size: Size): Form[] {
  const w = layerWidth(size)
  const h = w * PAGE_SHAPE
  const gap = w * LAYER_GAP
  const sheet = { width: w, height: h, corner: w * 0.085, depth: 0.05 }
  const hub: [number, number] = [0, -0.02]
  const services: [number, number][] = [
    [-0.28, 0.2],
    [0.28, 0.2],
    [-0.28, -0.24],
    [0.28, -0.24],
  ]
  return [
    ...page(w, gap),
    slab(0, 0, sheet, { z: 0, tone: TONE.moss, length: 0.45 }),
    ...services.map(([x, y]) =>
      tube((t) => [x * w * t, (hub[1] + (y - hub[1]) * t) * h], w * 0.35, w * 0.022, {
        z: 0.06,
        tone: TONE.cream,
        length: 0.25,
        density: 1.4,
      })
    ),
    ...services.map(([x, y]) => ball(x * w, y * h, w * 0.08, { z: 0.06, tone: TONE.cream, length: 0.4 })),
    ball(hub[0] * w, hub[1] * h, w * 0.12, { z: 0.06, tone: TONE.coral, length: 0.4 }),
    slab(0, 0, sheet, { z: -gap, tone: TONE.mint, length: 0.45 }),
    ...Array.from({ length: 10 }, (_, i) =>
      slab(
        ((i % 5) - 2) * w * 0.18,
        (i < 5 ? 0.17 : -0.17) * h,
        { width: w * 0.145, height: h * 0.26, corner: w * 0.035, depth: 0.09 },
        { z: -gap + 0.04, tone: i === 6 ? TONE.coral : TONE.ink, length: 0.36 }
      )
    ),
  ]
}

/** On a phone the readings rise from the field to a cloud above it. This is the share of the height the field takes. */
export const FIELD_UP = 0.38

/** Where the cable runs, from the field to the cloud, as fractions of the pipeline. */
const cableEnds = (size: Size) =>
  isTall(size) ? [FIELD_UP, FIELD_UP + ((1 - FIELD_UP) * (CLOUD_START - FIELD_END)) / (1 - FIELD_END)] : [FIELD_END, CLOUD_START]

/** A field with one strand per sensor, a cable, and a cloud. */
function pipeline(size: Size): Form[] {
  const tall = isTall(size)
  // `long` runs from the field to the cloud, `wide` across it.
  const [long, wide] = tall ? [size.height, size.width] : [size.width, size.height]
  const turned = (along: number, across: number): [number, number] => (tall ? [across, along] : [along, across])
  const [fieldEnd, cloudStart] = cableEnds(size)
  const field: Form = {
    area: 0,
    at(u, v, random) {
      const lean = tall ? 1.9 + 0.3 * sin(u * 9 + v * 4) : -1.2 + 0.3 * sin(u * 9 + v * 4)
      const along = (u * fieldEnd - 0.5) * long + (random() - 0.5) * 0.006
      const across = (v - 0.5) * wide * 0.88 + (random() - 0.5) * 0.008
      return { root: [...turned(along, across), 0], normal: [0, 0, 1], comb: [cos(lean) * 0.6, sin(lean) * 0.6, 0] }
    },
    exactly: { strands: PIPELINE.sensors, columns: tall ? 80 : 200 },
    tone: TONE.moss,
    length: tall ? 1 : 1.35,
    width: tall ? 2.6 : 3.4,
  }
  const cloudRoom = long * (1 - cloudStart)
  const puff = tall ? min(cloudRoom * 0.56, wide * 0.36) : min(cloudRoom * 0.46, wide * 0.42)
  const [cloudX, cloudY] = turned(long * (cloudStart - 0.5) + (tall ? puff * 0.8 : cloudRoom * 0.46), 0)
  const start = (fieldEnd - 0.5) * long
  const end = (tall ? cloudY : cloudX) - puff * 0.6
  const cable = tube((t) => turned(start + t * (end - start), sin(t * 2 * PI) * wide * 0.05), long * 0.16, tall ? 0.016 : wide * 0.018, {
    tone: TONE.cream,
    length: 0.3,
    density: 0.8,
  })
  const cloud = { tone: TONE.cream, length: 0.9 }
  return [
    field,
    cable,
    ball(cloudX - puff * 0.55, cloudY - puff * 0.18, puff * 0.5, cloud),
    ball(cloudX + puff * 0.5, cloudY - puff * 0.2, puff * 0.46, cloud),
    ball(cloudX, cloudY + puff * 0.18, puff * 0.66, { ...cloud, z: 0.02 }),
    ball(cloudX + puff * 0.1, cloudY - puff * 0.32, puff * 0.42, { ...cloud, z: 0.05 }),
  ]
}

/** `turn` runs once around, clockwise from the top. */
const around = (turn: number, radius: number): [number, number] => [
  cos(PI / 2 - turn * 2 * PI) * radius,
  sin(PI / 2 - turn * 2 * PI) * radius,
]
const CREW_TONES = [TONE.cream, TONE.mint, TONE.cream, TONE.moss, TONE.mint]

/** One in the middle, five around. */
export function teamSpots({ width, height }: Size) {
  const u = min(width, height) * 0.94
  return [
    { x: 0, y: 0, radius: u * 0.165, tone: TONE.coral as number },
    ...CREW_TONES.map((tone, i) => {
      const [x, y] = around(i / 5, u * 0.33)
      return { x, y, radius: u * 0.15, tone: tone as number }
    }),
  ]
}

const team = (size: Size): Form[] => teamSpots(size).map(({ x, y, radius, tone }) => ball(x, y, radius, { tone, length: 0.9 }))

export const mindRadius = ({ width, height }: Size) => min(width, height) * 0.25
/** How far out the ring sits, against the radius of the mind. */
const ORBIT = 1.66

/** The one from the middle has grown, and the others became its tools. */
function mind(size: Size): Form[] {
  const r = mindRadius(size)
  return [
    ball(0, 0, r, { tone: TONE.coral, length: 1.1 }),
    tube((t) => around(t, r * ORBIT), r * ORBIT * 2 * PI, r * 0.028, { tone: TONE.cream, length: 0.2, density: 1.6 }),
    ...CREW_TONES.map((tone, i) => ball(...around(i / 5, r * ORBIT), r * 0.2, { tone, length: 0.45, z: 0.02 })),
  ]
}

/** The spots the page writes a label next to. */
export function labelPoints(stage: Stage, size: Size): Point[] {
  if (stage === 'mind') return CREW_TONES.map((_, i) => [...around(i / 5, mindRadius(size) * ORBIT), 0])
  if (stage !== 'layers') return []
  const w = layerWidth(size)
  const [edge, gap] = [(w * PAGE_SHAPE) / 2, w * LAYER_GAP]
  return [
    [w * 0.12, -edge, gap],
    [w * -0.32, -edge, 0],
    [w * -0.1, edge, -gap],
  ]
}

// ---- Skills. One key per group with a logo on it, and a space bar for the last.

/** The colour of each key, and the logos on it. A tone after a logo replaces its own colours. */
const KEYS: { tone: number; logos: [mark: Mark, tone?: number][] }[] = [
  { tone: TONE.otto, logos: [[MARKS.anthropic]] },
  { tone: TONE.cream, logos: [[MARKS.cloudflare]] },
  { tone: TONE.blue, logos: [[MARKS.docker, TONE.cream]] },
  { tone: TONE.ink, logos: [[MARKS.react]] },
  { tone: TONE.mint, logos: [[MARKS.postgresql]] },
  { tone: TONE.cream, logos: [[MARKS.python]] },
  { tone: TONE.coral, logos: [[MARKS.t3Code], [MARKS.claudeCode, TONE.cream], [MARKS.codex]] },
]

/** Each key's middle and size, measured from the middle of the keyboard. The page puts its buttons there. */
export function keyLayout(width: number, height: number) {
  const columns = 3
  const barRow = 0.68
  const rows = (SKILLS.length - 1) / columns + barRow
  const cell = min(width / columns, height / rows)
  const cap = cell * 0.88
  const keys = SKILLS.map((_, i) => {
    const isBar = i === SKILLS.length - 1
    return {
      x: isBar ? 0 : ((i % columns) - (columns - 1) / 2) * cell,
      y: isBar ? ((barRow - rows) / 2) * cell : ((rows - 1) / 2 - Math.floor(i / columns)) * cell,
      width: isBar ? cell * (columns - 1) + cap : cap,
      height: isBar ? cap * 0.6 : cap,
    }
  })
  return { cap, keys }
}

function skills({ width, height }: Size): Form[] {
  const { cap, keys } = keyLayout(width, height)
  return KEYS.flatMap(({ tone, logos }, i) => {
    const key = keys[i]
    const group = GROUP.skill + i
    const size = min(key.width, key.height) * 0.62
    // Fur as long as on a big key would hide the logo on a small one.
    const fur = min(1, cap / 0.42)
    return [
      slab(
        key.x,
        key.y,
        { width: key.width, height: key.height, corner: cap * 0.27, depth: cap * 0.2, rim: cap * 0.2 },
        { tone, length: 0.55 * fur, group }
      ),
      ...logos.map(([logo, logoTone], n) =>
        mark(logo, { x: key.x + (n - (logos.length - 1) / 2) * cap * 0.8, y: key.y, width: size * 1.1, height: size }, cap * 0.06, {
          z: cap * 0.21,
          tone: logoTone,
          length: 0.26 * fur,
          group,
          density: 3,
        })
      ),
    ]
  })
}

// ---- Projects

export const ottoSize = ({ width, height }: Size) => min(width, height) * 0.68

function otto(size: Size): Form[] {
  const side = ottoSize(size)
  return [
    slab(
      0,
      0,
      { width: side, height: side, corner: side * 0.36, depth: side * 0.3, rim: side * 0.46, combed: -1.2 },
      { tone: TONE.otto, length: 1.25 }
    ),
  ]
}

/** An agent chat, felted. */
function lumen({ width, height }: Size): Form[] {
  const w = min(width * 0.74, height * 0.78)
  const h = w * 0.98
  const block = (x: number, y: number, bw: number, bh: number, tone: number, part: number) =>
    slab(
      x * w,
      y * h,
      { width: bw * w, height: bh * h, corner: bh * h * 0.45, depth: 0.04 },
      { z: 0.05, tone, length: 0.42, group: GROUP.lumen + part }
    )
  const line = (y: number, length: number, part: number) =>
    slab(
      w * (-0.4 + length / 2),
      y * h,
      { width: w * length, height: h * 0.036, corner: 0.1, depth: 0.016, combed: 0 },
      { z: 0.05, tone: TONE.ink, length: 0.28, group: GROUP.lumen + part, density: 1.8 }
    )
  return [
    slab(0, 0, { width: w, height: h, corner: w * 0.1, depth: 0.06 }, { tone: TONE.cream, length: 0.5 }),
    block(0.2, 0.36, 0.46, 0.13, TONE.moss, 0),
    block(0, 0.13, 0.82, 0.15, TONE.mint, 1),
    ball(-w * 0.32, h * 0.13, w * 0.035, { z: 0.08, tone: TONE.coral, length: 0.35, group: GROUP.lumen + 1 }),
    line(-0.03, 0.74, 2),
    line(-0.1, 0.62, 3),
    line(-0.17, 0.68, 4),
    block(-0.24, -0.35, 0.32, 0.125, TONE.coral, 5),
    block(0.1, -0.35, 0.28, 0.125, TONE.moss, 6),
  ]
}

function cardwatch({ width, height }: Size): Form[] {
  const w = min(width * 0.78, height * 1.1)
  const h = w / 1.586
  const digits = Array.from({ length: 16 }, (_, i) =>
    ball(-w * 0.4 + i * w * 0.046 + Math.floor(i / 4) * w * 0.03, -h * 0.19, w * 0.016, {
      z: 0.055,
      tone: TONE.ink,
      length: 0.28,
      density: 1.8,
    })
  )
  return [
    slab(0, 0, { width: w, height: h, corner: w * 0.055, depth: 0.06 }, { tone: TONE.silk, length: 0.6 }),
    slab(
      -w * 0.34,
      h * 0.08,
      { width: w * 0.15, height: h * 0.2, corner: w * 0.025, depth: 0.03 },
      { z: 0.05, tone: TONE.cream, length: 0.35, density: 1.5 }
    ),
    ...digits,
    ball(w * 0.3, h * 0.28, w * 0.058, { z: 0.04, tone: TONE.coral, length: 0.4 }),
    ball(w * 0.37, h * 0.28, w * 0.058, { z: 0.05, tone: TONE.cream, length: 0.4 }),
  ]
}

// ---- The two lettered sheets

function hero(size: Size): Form[] {
  const { width, height } = size
  const tall = isTall(size)
  const word = { text: 'Manoj', x: 0, y: tall ? -0.34 : -0.3, width: width * (tall ? 0.94 : 0.9), height: height * 0.52 }
  return letteredCoat(width * 1.07, height * 1.1, word, tall ? { density: 6, length: 0.8 } : { density: 1.8 }, { length: 0.85 })
}

function contact(size: Size): Form[] {
  const { width, height } = size
  const tall = isTall(size)
  const word = { text: tall ? 'Say\nhi' : 'Say hi', x: 0, y: tall ? -0.12 : -0.2, width: width * 0.9, height: height * (tall ? 0.5 : 0.62) }
  return letteredCoat(width * 1.07, height * 1.12, word, { density: tall ? 3 : 1.8 }, { length: 0.85 })
}

export const SHAPES: Record<Stage, (size: Size) => Form[]> = {
  hero,
  cursor,
  screen: ({ width, height }) => page(min(width * 0.86, height * 1.05), 0),
  layers,
  pipeline,
  team,
  mind,
  otto,
  lumen,
  cardwatch,
  skills,
  contact,
}

/** The camera at each chapter. It glides from one to the next. */
export const SHOT: Record<Stage, [pitch: number, yaw: number, roll: number]> = {
  hero: [0, 0, 0],
  cursor: [-0.08, -0.42, 0.02],
  screen: [-0.16, 0.3, 0.02],
  layers: [0.34, 0.74, 0],
  pipeline: [-0.5, 0, 0],
  team: [0, 0, 0],
  mind: [0, 0, 0],
  otto: [0, 0, 0],
  lumen: [-0.12, -0.34, 0],
  cardwatch: [-0.3, 0.42, 0.08],
  skills: [-0.24, 0.16, 0.02],
  contact: [0, 0, 0],
}

/** How far the camera goes in on the way out of a chapter. */
export const PUSH: Partial<Record<Stage, number>> = {
  hero: 0.5,
  cursor: 0.12,
  screen: 0.25,
  layers: 0.75,
  pipeline: -0.25,
  mind: 0.45,
  otto: 0.3,
  cardwatch: 0.2,
  skills: 0.4,
}

// ---- Which pieces turn into which

/** The cable and the cloud have strands of the normal width, and the field has wide ones. */
const isWide = (coat: Coat, at: number) => coat[at + PART.group] - Math.floor(coat[at + PART.group]) > 0.125
const depthOf = (coat: Coat, at: number) => coat[at + PART.root + 2]

/** The piece of a shape the strand at `at` belongs to. Each piece spreads over the whole next shape, so a cursor can widen into a screen. */
export function pieceOf(stage: Stage, coat: Coat, at: number) {
  if (stage === 'cursor') return coat[at + PART.tone]
  if (stage === 'layers') return depthOf(coat, at) > 0.12 ? 0 : depthOf(coat, at) > -0.12 ? 1 : 2
  if (stage === 'pipeline') return Number(isWide(coat, at))
  return 0
}

type Test = (coat: Coat, at: number) => boolean
const isCoral: Test = (coat, at) => coat[at + PART.tone] === TONE.coral
/** Strands that have to become one certain part of a shape. The services become the field, and the lead becomes the mind. */
export const HEIRS: Partial<Record<Stage, [from: Test, to: Test]>> = {
  pipeline: [(coat, at) => Math.abs(depthOf(coat, at)) < 0.12, isWide],
  mind: [isCoral, isCoral],
}
