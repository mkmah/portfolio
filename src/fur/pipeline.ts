import * as THREE from 'three'
import { PIPELINE } from '~/data/profile'

/** Where things sit across the pipeline stage, from 0 at its left edge to 1. */
export const FIELD_END = 0.64
export const CLOUD_START = 0.76

const COLUMNS = 128
const ROWS = 32
const LAST_FIELD_COLUMN = Math.floor(COLUMNS * FIELD_END)
/** Stage widths a reading travels in a second. */
const SPEED = 0.34

const approach = (value: number, target: number, rate: number) => value + (target - value) * Math.min(1, rate)

/** Readings move along the field to the cloud. While the line is cut they pile up in front of it. */
export class Pipeline {
  readonly texture: THREE.DataTexture
  delivered = 0
  saved = 0
  cut = false
  /** 1 when the cable is fully gone. */
  cutAmount = 0

  private readonly pixels = new Uint8Array(COLUMNS * ROWS)
  private readonly field = new Float32Array(COLUMNS * ROWS)
  private readonly rows = Array.from({ length: ROWS }, () => ({ speed: 0.8 + Math.random() * 0.5, phase: Math.random() * 9 }))
  private pile = 0
  private line = 1
  private cloud = 0.4
  private leftover = 0

  constructor() {
    this.texture = new THREE.DataTexture(this.pixels, COLUMNS, ROWS, THREE.RedFormat)
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter
    for (let i = 0; i < 90; i++) this.step(1 / 30, i / 30)
    this.delivered = 0
  }

  setCut(cut: boolean) {
    this.cut = cut
    if (cut) this.saved = 0
  }

  step(dt: number, time: number) {
    this.count(dt)
    this.move(dt, time)
    this.paint(time)
  }

  private count(dt: number) {
    const arriving = dt * PIPELINE.readingsPerSecond
    if (this.cut) {
      this.saved += arriving
      this.pile = approach(this.pile, 1, dt * 0.35)
      this.line = approach(this.line, 0, dt * 14)
      this.cloud = approach(this.cloud, 0, dt * 1.8)
    } else {
      const flushed = Math.min(this.saved, dt * Math.max(30_000, this.saved * 1.4))
      this.saved -= flushed
      this.delivered += arriving + flushed
      this.pile = approach(this.pile, 0, dt * 1.5)
      this.line = approach(this.line, 1, dt * 8)
      this.cloud = approach(this.cloud, this.pile > 0.05 ? 1 : 0.45, dt * 3)
    }
    this.cutAmount = approach(this.cutAmount, this.cut ? 1 : 0, dt * 9)
  }

  private move(dt: number, time: number) {
    this.leftover += dt * COLUMNS * SPEED
    const steps = Math.floor(this.leftover)
    this.leftover -= steps
    if (!steps) return
    for (let row = 0; row < ROWS; row++) {
      const offset = row * COLUMNS
      const { speed, phase } = this.rows[row]
      this.field.copyWithin(offset + steps, offset, offset + LAST_FIELD_COLUMN + 1 - steps)
      const pulse = Math.sin(time * speed * 2.6 + phase) * 0.5 + Math.sin(time * 1.3 * speed + phase * 3) * 0.5
      this.field.fill(Math.max(0, pulse - 0.12) * 1.5, offset, offset + steps)
    }
  }

  private paint(time: number) {
    const wall = LAST_FIELD_COLUMN * (1 - this.pile * 0.55)
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const index = row * COLUMNS + column
        let value: number
        if (column <= LAST_FIELD_COLUMN) value = this.pile > 0.02 && column > wall ? 0.95 : this.field[index]
        else if (column < COLUMNS * CLOUD_START) value = this.line * (0.45 + 0.55 * Math.sin(column * 0.9 - time * 16))
        else value = this.cloud * (0.3 + 0.2 * Math.sin(column * 0.35 + row * 0.3 - time * 2))
        this.pixels[index] = Math.max(0, Math.min(1, value)) * 255
      }
    }
    this.texture.needsUpdate = true
  }
}
