import * as THREE from 'three'
import { MARK } from '~/data/mark'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const CARD_WIDTH = 2.36
const CARD_HEIGHT = 3.4
const CARD_DEPTH = 0.05
const CORNER = 0.22
/** From the end of the strap to the middle of the card. */
const HANG = CARD_HEIGHT / 2 + 0.62

const ROPE_POINTS = 12
const ROPE_LENGTH = 1.7
/** The strap is a reel. It pulls out this many times its length. */
const MAX_STRETCH = 5
const RIBBON_STEPS = 24
const RIBBON_HALF_WIDTH = 0.17

const GRAVITY = 26
const STEP = 1 / 120

const PAPER = '#fff8ee'
const CORAL = '#ff5a36'

interface Knot {
  at: THREE.Vector3
  before: THREE.Vector3
}

/** A photo badge on a stretchy strap. It lives in its own units; `group` places it in the scene. */
export class Badge {
  readonly group = new THREE.Group()
  /** Turns the card a little toward the cursor, from -1 to 1. */
  lookX = 0
  /** Which way is down for it, sideways. A tilted phone changes this, from -1 to 1. */
  sway = 0

  private readonly card = new THREE.Group()
  private readonly body: THREE.Mesh
  private readonly ribbon: THREE.Mesh<THREE.BufferGeometry>
  /** The strap, then one last knot in the middle of the card. */
  private readonly knots: Knot[] = Array.from({ length: ROPE_POINTS + 1 }, () => ({ at: new THREE.Vector3(), before: new THREE.Vector3() }))
  private readonly curve = new THREE.CatmullRomCurve3(this.knots.slice(0, ROPE_POINTS).map((knot) => knot.at))
  private readonly raycaster = new THREE.Raycaster()

  private stretch = 1
  private stretchSpeed = 0
  private yaw: number
  private yawSpeed = 0
  private facing = 0
  private grip: number | null = null
  private readonly aim = new THREE.Vector3()
  private leftover = 0

  constructor(renderer: THREE.WebGLRenderer, photo: HTMLImageElement, still: boolean) {
    const generator = new THREE.PMREMGenerator(renderer)
    const envMap = generator.fromScene(new RoomEnvironment(), 0.04).texture
    generator.dispose()

    const outline = roundedCard(new THREE.Shape(), CARD_WIDTH / 2, CARD_HEIGHT / 2, CORNER)
    this.body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, { depth: CARD_DEPTH, bevelEnabled: false, curveSegments: 24 }),
      new THREE.MeshPhysicalMaterial({ color: BLACK, roughness: 0.5, envMap, envMapIntensity: 0.5 })
    )
    this.body.position.z = -CARD_DEPTH / 2
    const front = cardFace(outline, frontFace(photo), envMap)
    front.position.z = CARD_DEPTH / 2 + 0.0115
    const back = cardFace(outline, backFace(), envMap)
    back.position.z = -CARD_DEPTH / 2 - 0.0115
    back.rotation.y = Math.PI
    this.card.add(this.body, front, back, holder(envMap), fittings(envMap))

    this.ribbon = strap(envMap)
    const sun = new THREE.DirectionalLight('#ffffff', 1.6)
    sun.position.set(-3, 4, 7)
    this.group.add(this.card, this.ribbon, sun, sun.target)

    this.yaw = still ? -0.25 : 1.5
    this.knots.forEach((knot, i) => {
      const link = ROPE_LENGTH / (ROPE_POINTS - 1)
      knot.at.set(still ? 0 : i * 0.16, still ? -i * link : i * link * 0.3, 0)
      if (i === ROPE_POINTS) knot.at.y = this.knots[i - 1].at.y - HANG
      knot.before.copy(knot.at)
    })
    this.pose()
  }

  get position() {
    return this.card.position
  }

  get isHeld() {
    return this.grip !== null
  }

  isUnder(pointer: THREE.Vector2, camera: THREE.Camera) {
    this.raycaster.setFromCamera(pointer, camera)
    return this.raycaster.intersectObject(this.body).length > 0
  }

  /** `point` is in the badge's own units. */
  grab(point: THREE.Vector3) {
    const top = this.knots[ROPE_POINTS - 1].at
    const middle = this.knots[ROPE_POINTS].at
    this.grip = THREE.MathUtils.clamp(top.distanceTo(point) / top.distanceTo(middle), 0.1, 1.6)
    this.aim.copy(point)
  }

  drag(point: THREE.Vector3) {
    if (this.grip === null) return
    this.aim.copy(point)
    const reach = this.aim.length() - HANG * this.grip
    this.stretch = THREE.MathUtils.clamp(reach / ROPE_LENGTH, 1, MAX_STRETCH)
    this.stretchSpeed = 0
    const furthest = ROPE_LENGTH * MAX_STRETCH + HANG * this.grip
    if (this.aim.length() > furthest) this.aim.setLength(furthest)
  }

  release() {
    this.grip = null
  }

  /** Turns it over. Without motion it is simply the other way round. */
  flip(instantly: boolean) {
    this.facing = this.facing ? 0 : Math.PI
    if (!instantly) return
    this.yaw = this.facing
    this.pose()
  }

  step(dt: number) {
    this.leftover += dt
    for (; this.leftover > STEP; this.leftover -= STEP) this.simulate(STEP)
    this.pose()
  }

  private simulate(h: number) {
    if (this.grip === null) {
      this.stretchSpeed += ((1 - this.stretch) * 210 - this.stretchSpeed * 11) * h
      this.stretch = Math.max(0.55, this.stretch + this.stretchSpeed * h)
    }

    const move = new THREE.Vector3()
    this.knots.forEach((knot, i) => {
      if (!i) return
      move.subVectors(knot.at, knot.before).multiplyScalar(0.992)
      knot.before.copy(knot.at)
      knot.at.add(move)
      knot.at.x += GRAVITY * this.sway * h * h
      knot.at.y -= GRAVITY * h * h
    })

    const top = this.knots[ROPE_POINTS - 1]
    const middle = this.knots[ROPE_POINTS]
    const link = (ROPE_LENGTH * this.stretch) / (ROPE_POINTS - 1)
    for (let pass = 0; pass < 24; pass++) {
      if (this.grip !== null) {
        move.lerpVectors(top.at, middle.at, this.grip).sub(this.aim).multiplyScalar(-0.3)
        top.at.add(move)
        middle.at.add(move)
      }
      this.knots[0].at.set(0, 0, 0)
      for (let i = 0; i < ROPE_POINTS - 1; i++) pull(this.knots[i], this.knots[i + 1], link, i ? 1 : 0, i === ROPE_POINTS - 2 ? 0.25 : 1)
      pull(top, middle, HANG, 1, 0.6)
    }

    const drift = THREE.MathUtils.clamp((middle.at.x - middle.before.x) / h, -9, 9)
    this.yawSpeed += ((this.facing + this.lookX * 0.35 - this.yaw) * 16 - this.yawSpeed * 2.6 + drift * 1.1) * h
    this.yaw += this.yawSpeed * h
  }

  private pose() {
    const up = new THREE.Vector3(0, 1, 0)
    const top = this.knots[ROPE_POINTS - 1].at
    const hang = new THREE.Vector3().subVectors(top, this.knots[ROPE_POINTS].at).normalize()
    this.card.quaternion.setFromUnitVectors(up, hang).multiply(new THREE.Quaternion().setFromAxisAngle(up, this.yaw))
    this.card.position.copy(top).addScaledVector(hang, -HANG)

    // The strap twists with the card near its end, and thins as it stretches.
    const positions = this.ribbon.geometry.attributes.position as THREE.BufferAttribute
    const point = new THREE.Vector3()
    const side = new THREE.Vector3()
    const half = RIBBON_HALF_WIDTH / Math.sqrt(Math.max(1, this.stretch))
    for (let i = 0; i <= RIBBON_STEPS; i++) {
      const k = i / RIBBON_STEPS
      const twist = this.yaw * (Math.max(0, k - 0.35) / 0.65)
      this.curve.getPoint(k, point)
      this.curve
        .getTangent(k, side)
        .cross(new THREE.Vector3(0, 0, 1))
        .normalize()
      side.multiplyScalar(half * Math.cos(twist))
      side.z += half * Math.sin(twist)
      positions.setXYZ(i * 2, point.x + side.x, point.y + side.y, point.z + side.z)
      positions.setXYZ(i * 2 + 1, point.x - side.x, point.y - side.y, point.z - side.z)
    }
    positions.needsUpdate = true
    this.ribbon.geometry.computeVertexNormals()
  }
}

function pull(a: Knot, b: Knot, distance: number, weightA: number, weightB: number) {
  const gap = new THREE.Vector3().subVectors(b.at, a.at)
  const length = gap.length() || 1e-6
  gap.multiplyScalar((length - distance) / length / (weightA + weightB))
  a.at.addScaledVector(gap, weightA)
  b.at.addScaledVector(gap, -weightB)
}

function drawn(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  // Phones show the badge at a third of the size.
  const scale = Math.min(innerWidth, innerHeight) < 600 ? 0.5 : 1
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const context = canvas.getContext('2d')!
  context.scale(scale, scale)
  draw(context)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const FACE_WIDTH = 1024
const FACE_HEIGHT = Math.round((FACE_WIDTH * CARD_HEIGHT) / CARD_WIDTH)

const BLACK = '#141416'

/** Draws the mark in a square. */
function stamp(context: CanvasRenderingContext2D, x: number, y: number, side: number, color: string) {
  context.save()
  context.translate(x, y)
  context.scale(side / MARK.side, side / MARK.side)
  context.translate(-MARK.left, -MARK.top)
  context.fillStyle = color
  context.fill(new Path2D(MARK.path))
  context.restore()
}

/** Prints the portrait in one ink, as halftone dots. */
function halftone(context: CanvasRenderingContext2D, photo: HTMLImageElement, x: number, y: number, side: number, ink: string, cell = 9) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = side
  const print = sheet.getContext('2d', { willReadFrequently: true })!
  print.imageSmoothingQuality = 'high'
  print.drawImage(photo, 0, 0, side, side)
  const image = print.getImageData(0, 0, side, side)
  const { data } = image
  const { r, g, b } = new THREE.Color(ink).convertLinearToSRGB()
  const turn = Math.PI / cell / Math.SQRT2
  for (let i = 0; i < data.length; i += 4) {
    const px = (i / 4) % side
    const py = Math.floor(i / 4 / side)
    const light = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255
    const dark = 1 - THREE.MathUtils.smoothstep(light, 0.06, 0.78)
    const dot = 0.5 + 0.25 * (Math.cos((px + py) * turn * 1.4142) + Math.cos((px - py) * turn * 1.4142))
    const covered = THREE.MathUtils.smoothstep(dark - dot * 0.96, -0.09, 0.09)
    data[i] = r * 255
    data[i + 1] = g * 255
    data[i + 2] = b * 255
    data[i + 3] *= covered
  }
  print.putImageData(image, 0, 0)
  context.drawImage(sheet, x, y)
}

type Align = 'left' | 'right'
function write(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  spacing = 0,
  align: Align = 'left'
) {
  context.font = font
  context.fillStyle = color
  context.letterSpacing = `${spacing}px`
  context.textAlign = align
  context.fillText(text, x, y)
}
const mono = (size: number) => `500 ${size}px GeistMono`
const sans = (size: number) => `600 ${size}px Geist`

/** One colour, one ink, the portrait as large as it goes. */
function frontFace(photo: HTMLImageElement) {
  return drawn(FACE_WIDTH, FACE_HEIGHT, (context) => {
    context.fillStyle = CORAL
    context.fillRect(0, 0, FACE_WIDTH, FACE_HEIGHT)
    halftone(context, photo, -190, 130, 1350, BLACK)
    stamp(context, 78, 84, 130, PAPER)
    write(context, 'Portfolio', FACE_WIDTH - 90, 142, mono(42), PAPER, 0, 'right')
    write(context, '2026', FACE_WIDTH - 90, 198, mono(42), PAPER, 0, 'right')
    write(context, 'Manoj', 78, FACE_HEIGHT - 176, sans(230), PAPER, -11)
    write(context, 'Senior AI Engineer', 86, FACE_HEIGHT - 92, mono(44), PAPER, -1)
    write(context, '@mkmah', FACE_WIDTH - 90, FACE_HEIGHT - 92, mono(44), PAPER, -1, 'right')
  })
}

/** A QR code for github.com/mkmah, one base-36 number per row. */
const QR_ROWS =
  'juoan a5s1t ekeot eky8t el7x9 a6vk1 jvfy7 1ou8 eutfg fb12a 8nccb 8syjl hfs2f djwkq au7ej aytm9 bj94k 1grc juwyf a7iu1 ekzqs ekdsv ekqa5 a6drt jwcxr'
    .split(' ')
    .map((row) => parseInt(row, 36))

function backFace() {
  return drawn(FACE_WIDTH, FACE_HEIGHT, (context) => {
    context.fillStyle = BLACK
    context.fillRect(0, 0, FACE_WIDTH, FACE_HEIGHT)
    stamp(context, 141, 96, 330, CORAL)
    ;['If found,', 'return to', 'the nearest', 'keyboard.'].forEach((line, i) =>
      write(context, line, 146, 560 + i * 104, sans(100), PAPER, -4)
    )

    const side = 400
    const left = 146
    const top = FACE_HEIGHT - side - 96
    context.fillStyle = PAPER
    context.beginPath()
    context.roundRect(left, top, side, side, 34)
    context.fill()
    context.fillStyle = BLACK
    const module = (side - 72) / QR_ROWS.length
    QR_ROWS.forEach((row, y) => {
      for (let x = 0; x < QR_ROWS.length; x++) {
        if ((row >> (QR_ROWS.length - 1 - x)) & 1)
          context.fillRect(left + 36 + x * module, top + 36 + y * module, module + 0.5, module + 0.5)
      }
    })
    ;['Scan for', 'my code'].forEach((line, i) => write(context, line, left + side + 40, top + side - 66 + i * 54, mono(42), PAPER, -1))
  })
}

function cardFace(outline: THREE.Shape, map: THREE.Texture, envMap: THREE.Texture) {
  const geometry = new THREE.ShapeGeometry(outline, 24)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / CARD_WIDTH + 0.5, position.getY(i) / CARD_HEIGHT + 0.5)
  return new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({ map, roughness: 0.8, clearcoat: 0.12, clearcoatRoughness: 0.45, envMap, envMapIntensity: 0.3 })
  )
}

/** The black grip the strap ends in, a steel link, and a ring through the slot of the holder. */
function fittings(envMap: THREE.Texture) {
  const steel = new THREE.MeshStandardMaterial({ color: '#c6c7cf', metalness: 1, roughness: 0.25, envMap, envMapIntensity: 1 })
  const plastic = new THREE.MeshPhysicalMaterial({ color: BLACK, roughness: 0.42, clearcoat: 0.3, envMap, envMapIntensity: 0.6 })
  const top = CARD_HEIGHT / 2
  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.24, 0.1, 4, 0.045), plastic)
  grip.position.y = top + 0.64
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 20), steel)
  pin.rotation.x = Math.PI / 2
  pin.position.set(0, top + 0.64, 0.055)
  const link = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 12, 40), steel)
  link.scale.y = 1.5
  link.position.y = top + 0.45
  // It goes round the bar above the slot.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.021, 12, 40), steel)
  ring.rotation.y = Math.PI / 2
  ring.position.y = top + SLOT + 0.095
  return new THREE.Group().add(grip, pin, link, ring)
}

/** How far above the card the slot for the strap is. */
const SLOT = 0.155

/** A black plastic frame with finger grips on both sides and a tab for the strap. */
function holder(envMap: THREE.Texture) {
  const x = CARD_WIDTH / 2
  const y = CARD_HEIGHT / 2
  const rim = 0.075
  const frame = roundedCard(new THREE.Shape(), x + rim, y + rim, CORNER + 0.04)
  // The window. It steps in at both sides, where the grips hold the card.
  const window = new THREE.Path()
  const inner = x - 0.012
  const [gripTop, gripBottom, gripIn] = [0.62, -0.42, inner - 0.12]
  window.moveTo(-inner, -y + 0.16)
  window.lineTo(-inner, gripBottom)
  window.lineTo(-gripIn, gripBottom)
  window.lineTo(-gripIn, gripTop)
  window.lineTo(-inner, gripTop)
  window.lineTo(-inner, y - 0.16)
  window.quadraticCurveTo(-inner, y - 0.012, -inner + 0.15, y - 0.012)
  window.lineTo(inner - 0.15, y - 0.012)
  window.quadraticCurveTo(inner, y - 0.012, inner, y - 0.16)
  window.lineTo(inner, gripTop)
  window.lineTo(gripIn, gripTop)
  window.lineTo(gripIn, gripBottom)
  window.lineTo(inner, gripBottom)
  window.lineTo(inner, -y + 0.16)
  window.quadraticCurveTo(inner, -y + 0.012, inner - 0.15, -y + 0.012)
  window.lineTo(-inner + 0.15, -y + 0.012)
  window.quadraticCurveTo(-inner, -y + 0.012, -inner, -y + 0.16)
  frame.holes.push(window)

  const tab = new THREE.Shape()
  tab.moveTo(-0.82, y + 0.05)
  tab.lineTo(-0.7, y + 0.27)
  tab.lineTo(0.7, y + 0.27)
  tab.lineTo(0.82, y + 0.05)
  const slot = new THREE.Path()
  slot.absellipse(0, y + SLOT, 0.26, 0.05, 0, Math.PI * 2)
  tab.holes.push(slot)

  const plastic = new THREE.MeshPhysicalMaterial({ color: BLACK, roughness: 0.45, clearcoat: 0.25, envMap, envMapIntensity: 0.6 })
  const cut = { depth: 0.13, bevelEnabled: false, curveSegments: 20 }
  const frameMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(frame, cut), plastic)
  frameMesh.position.z = -0.065
  const tabMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(tab, { ...cut, depth: 0.05 }), plastic)
  tabMesh.position.z = -0.025
  return new THREE.Group().add(frameMesh, tabMesh)
}

function roundedCard(shape: THREE.Shape, x: number, y: number, corner: number) {
  shape.moveTo(-x + corner, -y)
  shape.lineTo(x - corner, -y)
  shape.quadraticCurveTo(x, -y, x, -y + corner)
  shape.lineTo(x, y - corner)
  shape.quadraticCurveTo(x, y, x - corner, y)
  shape.lineTo(-x + corner, y)
  shape.quadraticCurveTo(-x, y, -x, y - corner)
  shape.lineTo(-x, -y + corner)
  shape.quadraticCurveTo(-x, -y, -x + corner, -y)
  return shape
}

function strap(envMap: THREE.Texture) {
  const map = drawn(512, 64, (context) => {
    context.fillStyle = BLACK
    context.fillRect(0, 0, 512, 64)
    write(context, 'MANOJ KUMAR MAHARANA', 24, 42, mono(28), PAPER, 4)
  })
  map.wrapS = THREE.RepeatWrapping

  const geometry = new THREE.BufferGeometry()
  const uv: number[] = []
  const index: number[] = []
  for (let i = 0; i <= RIBBON_STEPS; i++) {
    const u = (i / RIBBON_STEPS) * 1.7
    uv.push(u, 0, u, 1)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RIBBON_STEPS + 1) * 6), 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const ribbon = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.85, envMap, envMapIntensity: 0.42 })
  )
  ribbon.frustumCulled = false
  return ribbon
}
