import * as THREE from 'three'

const WIDTH = 128
const HEIGHT = 80
const STEP = 0.012

/** Remembers how the cursor last stroked each part of the screen, and lets the strands spring back. */
export class Brush {
  readonly texture: THREE.DataTexture
  private readonly cells = new Float32Array(WIDTH * HEIGHT * 4)
  private readonly pixels = new Uint16Array(WIDTH * HEIGHT * 4)
  /** Nothing has to be sent to the GPU while no strand is pressed. */
  private isFlat = false
  private last: { x: number; y: number } | null = null

  constructor() {
    this.texture = new THREE.DataTexture(this.pixels, WIDTH, HEIGHT, THREE.RGBAFormat, THREE.HalfFloatType)
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter
  }

  /** `x` and `y` run from 0 to 1, with y up. */
  stroke(x: number, y: number, aspect: number, radius: number) {
    const from = this.last ?? { x, y }
    this.last = { x, y }
    const dx = (x - from.x) * aspect
    const dy = y - from.y
    const distance = Math.hypot(dx, dy)
    if (distance < 1e-4) return
    this.isFlat = false
    const steps = Math.min(24, Math.ceil(distance / STEP))
    const strength = Math.min(1, distance * 30) * 0.6
    for (let i = 1; i <= steps; i++) {
      const k = i / steps
      this.dab(from.x + (x - from.x) * k, from.y + dy * k, dx / distance, dy / distance, aspect, radius, strength)
    }
  }

  private dab(x: number, y: number, dirX: number, dirY: number, aspect: number, radius: number, strength: number) {
    const top = Math.min(HEIGHT - 1, (y + radius) * HEIGHT)
    const right = Math.min(WIDTH - 1, (x + radius / aspect) * WIDTH)
    for (let row = Math.max(0, Math.floor((y - radius) * HEIGHT)); row <= top; row++) {
      for (let column = Math.max(0, Math.floor((x - radius / aspect) * WIDTH)); column <= right; column++) {
        const reach = Math.hypot((column / WIDTH - x) * aspect, row / HEIGHT - y) / radius
        if (reach >= 1) continue
        const amount = (1 - reach * reach) ** 2 * strength
        const at = (row * WIDTH + column) * 4
        this.cells[at] += (dirX - this.cells[at]) * amount
        this.cells[at + 1] += (dirY - this.cells[at + 1]) * amount
        this.cells[at + 2] = Math.min(1, this.cells[at + 2] + amount)
      }
    }
  }

  lift() {
    this.last = null
  }

  step(dt: number, seconds: number) {
    const fade = Math.exp(-dt / seconds)
    if (this.isFlat) return
    let most = 0
    for (let i = 2; i < this.cells.length; i += 4) most = Math.max(most, (this.cells[i] *= fade))
    if (most < 0.002) {
      this.cells.fill(0)
      this.isFlat = true
    }
    for (let i = 0; i < this.cells.length; i++) this.pixels[i] = THREE.DataUtils.toHalfFloat(this.cells[i])
    this.texture.needsUpdate = true
  }
}
