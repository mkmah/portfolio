const FRAMES_JUDGED = 50
const TOO_SLOW_MS = 21
const LONGEST_FRAME_MS = 250

export interface Effort {
  strands: number
  pixels: number
}
const FULL: Effort = { strands: 1, pixels: 1 }
const LIGHTER: Effort[] = [
  { strands: 1, pixels: 0.7 },
  { strands: 0.8, pixels: 0.7 },
  { strands: 0.65, pixels: 0.6 },
]

/**
 * A browser can also hold every page at 30 frames a second, as Safari does in Low Power Mode.
 * Drawing less changes nothing there, so when the lightest level is no faster, it goes back to full and stays.
 */
export class Pace {
  private readonly times: number[] = []
  private level = -1
  private atFull = 0
  private settled = false

  frame(milliseconds: number): Effort | null {
    if (this.settled || milliseconds > LONGEST_FRAME_MS) return null
    this.times.push(milliseconds)
    if (this.times.length < FRAMES_JUDGED) return null
    const median = this.times.sort((a, b) => a - b)[FRAMES_JUDGED / 2]
    this.times.length = 0
    if (median < TOO_SLOW_MS) return null

    if (this.level < 0) this.atFull = median
    if (this.level < LIGHTER.length - 1) return LIGHTER[++this.level]
    this.settled = true
    return median > this.atFull * 0.85 ? FULL : null
  }
}
