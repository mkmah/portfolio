import { FLOW_SLOT, STROKED_SLOT } from './shader'
import type { Strands } from './strands'

export const TONE = {
  coat: 0,
  silk: 1,
  cream: 2,
  coral: 3,
  otto: 4,
  mint: 5,
  ink: 6,
  moss: 7,
  sky: 8,
  blue: 9,
  amber: 12,
  orange: 13,
  violet: 14,
  denim: 15,
  bark: 16,
} as const

type Pair = [root: string, tip: string]

interface Coat {
  tones: Record<keyof typeof TONE, Pair>
  stroked: Pair
  flow: Pair
  silk: [string, string, string]
  rootShade: number
  sheen: number
}

const COATS: Record<'light' | 'dark', Coat> = {
  light: {
    tones: {
      coat: ['#b9bcc6', '#fbfbfd'],
      silk: ['#b9bcc6', '#fbfbfd'],
      cream: ['#c9bba8', '#fffaf1'],
      coral: ['#b3260c', '#ff5f33'],
      otto: ['#7d0212', '#e5182f'],
      mint: ['#6d9a86', '#c6e2d5'],
      ink: ['#08080a', '#26262e'],
      moss: ['#1c5c47', '#4aa283'],
      sky: ['#0a7fa8', '#3fd0f5'],
      blue: ['#1b4b8a', '#4a94e6'],
      amber: ['#c77a10', '#ffc648'],
      orange: ['#b8500a', '#ff9130'],
      violet: ['#3a14b8', '#8d5aff'],
      denim: ['#122a9c', '#3d62f5'],
      bark: ['#35100a', '#8a3a1c'],
    },
    stroked: ['#d9dbe3', '#ffffff'],
    flow: ['#d92f0f', '#ff8a52'],
    silk: ['#e2431c', '#ff6f3a', '#ffb868'],
    rootShade: 0.66,
    sheen: 0.04,
  },
  dark: {
    tones: {
      coat: ['#0c2019', '#2f6350'],
      silk: ['#0c2019', '#2f6350'],
      cream: ['#a39078', '#fff1dc'],
      coral: ['#a82a0a', '#ff7340'],
      otto: ['#7d0212', '#e5182f'],
      mint: ['#5d8573', '#b9d6c6'],
      ink: ['#0a1a14', '#16342a'],
      moss: ['#1f5644', '#4f9a7f'],
      sky: ['#0b7396', '#5cdcfa'],
      blue: ['#1a4680', '#5ba3f0'],
      amber: ['#b56d12', '#ffd061'],
      orange: ['#a84a0c', '#ff9a45'],
      violet: ['#3a14b8', '#8f5cff'],
      denim: ['#122a9c', '#3d62f5'],
      bark: ['#35100a', '#8a3a1c'],
    },
    stroked: ['#1f4537', '#7db59f'],
    flow: ['#c9502c', '#ffd9a0'],
    silk: ['#e2431c', '#ff7a45', '#ffc98a'],
    rootShade: 0.5,
    sheen: 0.045,
  },
}

export function wearCoat({ uniforms }: Strands, name: 'light' | 'dark') {
  const coat = COATS[name]
  const setPair = (slot: number, [root, tip]: Pair) => {
    uniforms.uTones.value[slot * 2].set(root)
    uniforms.uTones.value[slot * 2 + 1].set(tip)
  }
  for (const tone of Object.keys(TONE) as (keyof typeof TONE)[]) setPair(TONE[tone], coat.tones[tone])
  setPair(STROKED_SLOT, coat.stroked)
  setPair(FLOW_SLOT, coat.flow)
  coat.silk.forEach((color, i) => uniforms.uSilk.value[i].set(color))
  uniforms.uRootShade.value = coat.rootShade
  uniforms.uSheen.value = coat.sheen
}
