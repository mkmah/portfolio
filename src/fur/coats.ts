import type { Strands } from './strands'

/** Tones a shape can ask for. The shader treats `silk` specially: its colour follows the way a strand leans. */
export const TONE = { coat: 0, silk: 1, cream: 2, coral: 3, otto: 4, pink: 5, ink: 6, lilac: 7 } as const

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
      otto: ['#3a14b8', '#8d5aff'],
      pink: ['#c13a76', '#ff9fc4'],
      ink: ['#08080a', '#26262e'],
      lilac: ['#8672cf', '#cdbdff'],
    },
    stroked: ['#d9dbe3', '#ffffff'],
    flow: ['#d92f0f', '#ff8a52'],
    silk: ['#6a2bff', '#e83a96', '#ff5f2e'],
    rootShade: 0.66,
    sheen: 0.04,
  },
  dark: {
    tones: {
      coat: ['#0c2019', '#2f6350'],
      silk: ['#0c2019', '#2f6350'],
      cream: ['#a39078', '#fff1dc'],
      coral: ['#a82a0a', '#ff7340'],
      otto: ['#3a14b8', '#8f5cff'],
      pink: ['#a83068', '#ff94bd'],
      ink: ['#07130f', '#10251d'],
      lilac: ['#4a3a86', '#a48cf5'],
    },
    stroked: ['#1f4537', '#7db59f'],
    flow: ['#c9502c', '#ffd9a0'],
    silk: ['#7a45ff', '#f04898', '#ff9340'],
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
  setPair(10, coat.stroked)
  setPair(11, coat.flow)
  coat.silk.forEach((color, i) => uniforms.uSilk.value[i].set(color))
  uniforms.uRootShade.value = coat.rootShade
  uniforms.uSheen.value = coat.sheen
}
