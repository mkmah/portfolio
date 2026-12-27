/** Frames looked at before deciding. */
const WINDOW = 50
/** Slower than this, in milliseconds, is visible as lag. */
const TOO_SLOW = 21
/** Shares of the full strand count, from best to lightest. */
const SHARES = [1, 0.7, 0.45, 0.3]

/** Watches real frame times and says when to draw less. It never goes back up, so quality cannot flicker. */
export class Pace {
  private readonly times: number[] = []
  private level = 0

  /** Returns the new share of strands when it should change. */
  frame(milliseconds: number): number | null {
    // A pause this long is a hidden tab or a page load, not a slow GPU.
    if (milliseconds > 250) return null
    this.times.push(milliseconds)
    if (this.times.length < WINDOW) return null
    const median = this.times.sort((a, b) => a - b)[WINDOW / 2]
    this.times.length = 0
    if (median < TOO_SLOW || this.level === SHARES.length - 1) return null
    return SHARES[++this.level]
  }
}
