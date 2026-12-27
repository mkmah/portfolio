import { AGENT_STOPS, CAREER_END, CAREER_START, COMPANIES, CV_LINES, PIPELINE, ROLES, SKILLS } from '~/data/profile'
import type { Company } from '~/data/profile'
import { TONE } from './coats'
import { ball, letteredCoat, letters, slab, tube, type Form } from './forms'
import { CLOUD_START, FIELD_END } from './pipeline'
import { RISE_FROM } from './shader'

const { sin, cos, min, PI } = Math

export const STAGES = ['hero', 'career', 'agent', 'pipeline', 'skills', 'otto', 'lumen', 'cardwatch', 'more', 'ask', 'contact'] as const
export type Stage = (typeof STAGES)[number]

/** Each stage's parts light up through their own groups. */
export const GROUP = {
  ask: 0,
  agent: 21,
  more: 26,
  role: RISE_FROM,
  company: RISE_FROM + 5,
  lumen: RISE_FROM + 8,
  skill: RISE_FROM + 16,
}

export interface Size {
  /** World units. */
  width: number
  height: number
  /** Screen width over height. */
  aspect: number
}

const isTall = (size: Size) => size.aspect < 0.8

// ---- Career. The labels on the page use the same layout, so both read it from here.

export const COMPANY_ORDER: Company[] = ['newpage', 'quartic']
const COMPANY_TONE = { newpage: TONE.coral, quartic: TONE.otto }

interface Box {
  left: number
  width: number
  /** From the top. */
  middle: number
  height: number
}

/** Boxes as fractions of the career stage. */
export function careerLayout(tall: boolean): { roles: Box[]; words: Record<Company, Box> } {
  const rows = tall ? 8.4 : 6
  const middles = tall ? [1.95, 4.7, 5.7, 6.7, 7.7] : [1, 2.5, 3.5, 4.5, 5.5]
  const at = (year: number) => (year - CAREER_START) / (CAREER_END - CAREER_START)
  return {
    roles: ROLES.map((role, i) => ({
      left: at(role.from),
      width: at(role.to) - at(role.from),
      middle: middles[i] / rows,
      height: 0.6 / rows,
    })),
    words: {
      newpage: { left: 0, width: tall ? 0.8 : 0.4, middle: (tall ? 0.7 : 1) / rows, height: 1.7 / rows },
      quartic: { left: 0, width: tall ? 0.96 : 0.4, middle: (tall ? 3.3 : 3) / rows, height: 1.7 / rows },
    },
  }
}

function career(size: Size): Form[] {
  const { width, height } = size
  const { roles, words } = careerLayout(isTall(size))
  return [
    ...roles.map((box, i) =>
      slab(
        (box.left + box.width / 2 - 0.5) * width,
        (0.5 - box.middle) * height,
        { width: box.width * width, height: box.height * height, corner: box.height * height * 0.5, depth: 0.05, combed: 0 },
        { tone: COMPANY_TONE[ROLES[i].company], length: 0.55, group: GROUP.role + i }
      )
    ),
    ...COMPANY_ORDER.map((company, i) => {
      const box = words[company]
      return letters(
        {
          text: COMPANIES[company].word,
          x: (box.left - 0.5) * width,
          y: (0.5 - box.middle) * height,
          width: box.width * width,
          height: box.height * height,
          align: 'left',
          spacing: 0.035,
        },
        0.05,
        { tone: COMPANY_TONE[company], length: isTall(size) ? 0.3 : 0.32, group: GROUP.company + i, density: 2 }
      )
    }),
  ]
}

// ---- Agent. A ring with a ball at every stop, clockwise from the top.

export const ringRadius = (width: number, height: number) => min(width, height) * (width > height ? 0.31 : 0.36)
export const ringPoint = (t: number, radius: number): [number, number] => [
  cos(PI / 2 - t * 2 * PI) * radius,
  sin(PI / 2 - t * 2 * PI) * radius,
]

function agent({ width, height }: Size): Form[] {
  const radius = ringRadius(width, height)
  const tones = [TONE.cream, TONE.pink, TONE.coral, TONE.silk, TONE.cream]
  return [
    tube((t) => ringPoint(t, radius), radius * 2 * PI, radius * 0.1, { tone: TONE.lilac, length: 0.7 }),
    ...AGENT_STOPS.map((_, i) => {
      const [x, y] = ringPoint(i / AGENT_STOPS.length, radius)
      return ball(x, y, radius * 0.29, { group: GROUP.agent + i, tone: tones[i], length: 0.85, z: 0.02 })
    }),
  ]
}

// ---- Pipeline. A field with one strand per sensor, a cable, and a cloud.

function pipeline({ width, height }: Size): Form[] {
  const fieldWidth = width * FIELD_END
  const field: Form = {
    area: 0,
    at(u, v, random) {
      const angle = -1.2 + 0.3 * sin(u * 9 + v * 4)
      return {
        root: [-width / 2 + u * fieldWidth + (random() - 0.5) * 0.006, (v - 0.5) * height * 0.88 + (random() - 0.5) * 0.008, 0],
        normal: [0, 0, 1],
        comb: [cos(angle) * 0.6, sin(angle) * 0.6, 0],
      }
    },
    exactly: { strands: PIPELINE.sensors, columns: 200 },
    tone: TONE.lilac,
    length: 1.35,
    width: 3.4,
  }
  const cloudWidth = width * (1 - CLOUD_START)
  const cloudX = width * (CLOUD_START - 0.5) + cloudWidth * 0.46
  const puff = min(cloudWidth * 0.46, height * 0.42)
  const cable = tube(
    (t) => [-width / 2 + fieldWidth + t * (cloudX - puff * 0.6 + width / 2 - fieldWidth), sin(t * 2 * PI) * height * 0.05],
    width * 0.16,
    height * 0.018,
    { tone: TONE.cream, length: 0.3, density: 0.8 }
  )
  const cloud = { tone: TONE.cream, length: 0.9 }
  return [
    field,
    cable,
    ball(cloudX - puff * 0.55, -puff * 0.18, puff * 0.5, cloud),
    ball(cloudX + puff * 0.5, -puff * 0.2, puff * 0.46, cloud),
    ball(cloudX, puff * 0.18, puff * 0.66, { ...cloud, z: 0.02 }),
    ball(cloudX + puff * 0.1, -puff * 0.32, puff * 0.42, { ...cloud, z: 0.05 }),
  ]
}

// ---- Skills. One keycap per group, and a space bar for the last.

/** Each key's middle and size, measured from the middle of the stage. The page uses it to know which key is pointed at. */
export function keyLayout(width: number, height: number) {
  const columns = 3
  const barRow = 0.68
  const rows = (SKILLS.length - 1) / columns + barRow
  const cell = min(width / columns, height / rows)
  const cap = cell * 0.84
  const keys = SKILLS.map((_, i) => {
    const isBar = i === SKILLS.length - 1
    return {
      x: isBar ? 0 : ((i % columns) - (columns - 1) / 2) * cell,
      y: isBar ? ((barRow - rows) / 2 - 0.02) * cell : ((rows - 1) / 2 - Math.floor(i / columns)) * cell,
      width: isBar ? cell * (columns - 1) + cap : cap,
      height: isBar ? cap * 0.55 : cap,
    }
  })
  return { cap, keys }
}

function skills({ width, height }: Size): Form[] {
  const { cap, keys } = keyLayout(width, height)
  const looks = [
    [TONE.otto, TONE.cream],
    [TONE.coral, TONE.cream],
    [TONE.ink, TONE.cream],
    [TONE.lilac, TONE.ink],
    [TONE.pink, TONE.ink],
    [TONE.cream, TONE.ink],
    [TONE.coral, TONE.cream],
  ]
  return SKILLS.flatMap(({ key }, i) => {
    const isBar = i === SKILLS.length - 1
    const { x, y, width: capWidth, height: capHeight } = keys[i]
    const [tone, letterTone] = looks[i]
    const group = GROUP.skill + i
    return [
      slab(
        x,
        y,
        { width: capWidth, height: capHeight, corner: cap * 0.27, depth: cap * 0.2, rim: cap * 0.2 },
        { tone, length: 0.6, group }
      ),
      letters({ text: key, x, y, width: capWidth * 0.62, height: capHeight * (isBar ? 0.5 : 0.4) }, 0.012, {
        z: cap * 0.23,
        tone: letterTone,
        length: 0.3,
        group,
        density: 3,
      }),
    ]
  })
}

// ---- Projects

export const ottoSize = (width: number, height: number) => min(width, height) * 0.68

function otto({ width, height }: Size): Form[] {
  const side = ottoSize(width, height)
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
    block(0.2, 0.36, 0.46, 0.13, TONE.lilac, 0),
    block(0, 0.13, 0.82, 0.15, TONE.pink, 1),
    ball(-w * 0.32, h * 0.13, w * 0.035, { z: 0.08, tone: TONE.coral, length: 0.35, group: GROUP.lumen + 1 }),
    line(-0.03, 0.74, 2),
    line(-0.1, 0.62, 3),
    line(-0.17, 0.68, 4),
    block(-0.24, -0.35, 0.32, 0.125, TONE.coral, 5),
    block(0.1, -0.35, 0.28, 0.125, TONE.lilac, 6),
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

/** A board of tasks, the way herdr-beads shows them. */
function more({ width, height }: Size): Form[] {
  const columns = [6, 4, 3, 5]
  const tones = [TONE.lilac, TONE.pink, TONE.coral, TONE.cream]
  const bead = min(width / 4.4, height / 6.3)
  return columns.flatMap((count, column) =>
    Array.from({ length: count }, (_, row) =>
      ball((column - 1.5) * bead * 1.1, height / 2 - bead * (0.55 + row), bead * 0.4, {
        tone: tones[column],
        length: 0.62,
        group: GROUP.more + column,
      })
    )
  )
}

// ---- Ask. One ball per line of the CV, the oldest facts furthest out.

export function askBalls(width: number, height: number) {
  const reach = min(width, height) * 0.49
  const rings = [1, 7, 13]
  const balls: { x: number; y: number; radius: number }[] = []
  rings.forEach((count, ring) => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * PI + ring * 0.5
      const line = balls.length
      balls.push({
        x: cos(angle) * ring * reach * 0.385,
        y: sin(angle) * ring * reach * 0.385,
        radius: reach * (0.158 + 0.03 * sin(line * 2.4)),
      })
    }
  })
  return balls.slice(0, CV_LINES.length)
}

function ask({ width, height }: Size): Form[] {
  const toneOf = (from: string) =>
    from.startsWith('Newpage') ? TONE.coral : from.startsWith('Quartic') ? TONE.otto : from.startsWith('Skills') ? TONE.cream : TONE.pink
  return askBalls(width, height).map(({ x, y, radius }, line) =>
    ball(x, y, radius, { group: GROUP.ask + line, tone: toneOf(CV_LINES[line].from), length: 0.75 })
  )
}

// ---- The two lettered sheets

function hero(size: Size): Form[] {
  const { width, height } = size
  const tall = isTall(size)
  const word = { text: 'Manoj', x: 0, y: tall ? -0.34 : -0.3, width: width * (tall ? 0.94 : 0.9), height: height * 0.52 }
  return [letteredCoat(width * 1.07, height * 1.1, word, { length: 0.85 })]
}

function contact(size: Size): Form[] {
  const { width, height } = size
  const tall = isTall(size)
  const word = { text: tall ? 'Say\nhi' : 'Say hi', x: 0, y: tall ? -0.12 : -0.2, width: width * 0.9, height: height * (tall ? 0.5 : 0.62) }
  return [letteredCoat(width * 1.07, height * 1.12, word, { length: 0.85 })]
}

export const SHAPES: Record<Stage, (size: Size) => Form[]> = {
  hero,
  career,
  agent,
  pipeline,
  skills,
  otto,
  lumen,
  cardwatch,
  more,
  ask,
  contact,
}

/** How each sculpture is turned toward the viewer, and whether it follows the cursor. */
export const POSE: Partial<Record<Stage, [x: number, y: number, z: number]>> = {
  agent: [-0.42, 0, 0],
  skills: [-0.32, 0.18, 0.04],
  otto: [0, 0, 0],
  lumen: [-0.12, -0.3, 0],
  cardwatch: [-0.35, 0.42, 0.1],
  more: [-0.15, -0.25, 0],
  ask: [0, 0, 0],
}
