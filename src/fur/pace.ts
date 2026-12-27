/** Frames looked at before deciding. */
const WINDOW = 50
/** Slower than this, in milliseconds, is visible as lag. */
const TOO_SLOW = 21

export interface Effort {
  /** Share of the strands to draw. */
  strands: number
  /** Share of the pixels per side. */
  pixels: number
}
const FULL: Effort = { strands: 1, pixels: 1 }
/** A softer picture is hard to notice and thin fur is not, so pixels go first. */
const LIGHTER: Effort[] = [
  { strands: 1, pixels: 0.7 },
  { strands: 0.8, pixels: 0.7 },
  { strands: 0.65, pixels: 0.6 },
]

/**
 * Watches real frame times and says when to draw less.
 *
 * A browser can also hold every page at 30 frames a second, as Safari does in Low Power Mode.
 * Drawing less changes nothing there, so when the lightest level is no faster, it goes back to full and stays.
 */
export class Pace {
  private readonly times: number[] = []
  private level = -1
  private atFull = 0
  private settled = false

  /** Returns the new effort when it should change. */
  frame(milliseconds: number): Effort | null {
    // A pause this long is a hidden tab or a page load, not a slow GPU.
    if (this.settled || milliseconds > 250) return null
    this.times.push(milliseconds)
    if (this.times.length < WINDOW) return null
    const median = this.times.sort((a, b) => a - b)[WINDOW / 2]
    this.times.length = 0
    if (median < TOO_SLOW) return null

    if (this.level < 0) this.atFull = median
    if (this.level < LIGHTER.length - 1) return LIGHTER[++this.level]
    this.settled = true
    return median > this.atFull * 0.85 ? FULL : null
  }
}
