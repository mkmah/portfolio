import * as THREE from 'three'

const CREAM = '#fff1dc'
const TUBE = 0.027

/** A pair of eyes. They follow the cursor, blink, and smile while they are being stroked. */
export class Eyes {
  readonly group = new THREE.Group()
  private readonly open: THREE.Mesh[]
  private readonly smiling: THREE.Mesh[]
  private joy = 0
  private blink = 0
  private nextBlink = 2

  /** Lights in a hidden group go out, so eyes that are not always there use the scene's. */
  constructor(color = CREAM, lit = true) {
    const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35 })
    this.open = [0, 1].map(() => new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.085, 8, 24), material))
    this.smiling = [0, 1].map(() => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.075, TUBE, 12, 32, Math.PI), material)
      for (const x of [-0.075, 0.075]) {
        const end = new THREE.Mesh(new THREE.SphereGeometry(TUBE, 12, 12), material)
        end.position.x = x
        arc.add(end)
      }
      return arc
    })
    const sun = new THREE.DirectionalLight('#ffffff', 2.2)
    sun.position.set(-2, 4, 5)
    this.group.add(...this.open, ...this.smiling)
    if (lit) this.group.add(sun, new THREE.HemisphereLight('#ffffff', '#9080ff', 1.6))
  }

  /** How far a happy one is hopping, for the fur to follow. */
  hop(time: number) {
    return Math.abs(Math.sin(time * 7)) * 0.05 * this.joy
  }

  update(options: {
    x: number
    y: number
    size: number
    shown: number
    mouse: { x: number; y: number }
    time: number
    dt: number
    /** Whether there is a pointer that can stroke them. */
    strokable: boolean
  }) {
    const { x, y, size, shown, mouse, time, dt, strokable } = options
    this.group.visible = shown > 0.01
    if (!this.group.visible) return

    const petted = strokable && Math.hypot(mouse.x - x, mouse.y - y) < size * 0.45
    this.joy += ((petted ? 1 : 0) - this.joy) * (1 - Math.exp(-dt * 9))
    if (time > this.nextBlink) {
      this.blink = 1
      this.nextBlink = time + 2 + Math.random() * 3
    }
    this.blink = Math.max(0, this.blink - dt * 6)

    const lookX = THREE.MathUtils.clamp((mouse.x - x) / 1.2, -1, 1)
    const lookY = THREE.MathUtils.clamp(mouse.y - y, -1, 1)
    const lid = 1 - 0.92 * Math.sin(this.blink * Math.PI)
    const scale = size * 1.05 * shown
    this.group.position.set(x, y + this.hop(time), 0)
    const place = (eye: THREE.Mesh, i: number, height: number) =>
      eye.position.set((i ? 1 : -1) * size * 0.165 + lookX * size * 0.07, size * height + lookY * size * 0.05, size * 0.36)
    this.open.forEach((eye, i) => {
      place(eye, i, 0.09)
      eye.scale.set(scale, scale * lid, scale * 0.5)
      eye.visible = this.joy < 0.5
    })
    this.smiling.forEach((eye, i) => {
      place(eye, i, 0.07)
      eye.scale.setScalar(scale)
      eye.visible = this.joy >= 0.5
    })
  }
}
