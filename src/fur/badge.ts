import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const CARD_WIDTH = 2.36
const CARD_HEIGHT = 3.4
const CARD_DEPTH = 0.05
const CORNER = 0.22
/** From the end of the strap to the middle of the card. */
const HANG = CARD_HEIGHT / 2 + 0.28

const ROPE_POINTS = 12
const ROPE_LENGTH = 1.7
/** The strap is a reel. It pulls out this many times its length. */
const MAX_STRETCH = 5
const RIBBON_STEPS = 24
const RIBBON_HALF_WIDTH = 0.17

const GRAVITY = 26
const STEP = 1 / 120

const PAPER = '#fff8ee'
const INK = '#141418'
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

    const outline = cardOutline()
    this.body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, {
        depth: CARD_DEPTH,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 3,
        curveSegments: 24,
      }),
      new THREE.MeshPhysicalMaterial({ color: PAPER, roughness: 0.4, envMap, envMapIntensity: 0.42 })
    )
    this.body.position.z = -CARD_DEPTH / 2
    const front = cardFace(outline, frontFace(photo), envMap)
    front.position.z = CARD_DEPTH / 2 + 0.0135
    const back = cardFace(outline, backFace(), envMap)
    back.position.z = -CARD_DEPTH / 2 - 0.0135
    back.rotation.y = Math.PI
    this.card.add(this.body, front, back, clasp(envMap))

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

  flip() {
    this.facing = this.facing ? 0 : Math.PI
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
      const twist = this.yaw * Math.max(0, k - 0.35) * 1.23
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

function cardOutline() {
  const outline = new THREE.Shape()
  const x = CARD_WIDTH / 2
  const y = CARD_HEIGHT / 2
  outline.moveTo(-x + CORNER, -y)
  outline.lineTo(x - CORNER, -y)
  outline.quadraticCurveTo(x, -y, x, -y + CORNER)
  outline.lineTo(x, y - CORNER)
  outline.quadraticCurveTo(x, y, x - CORNER, y)
  outline.lineTo(-x + CORNER, y)
  outline.quadraticCurveTo(-x, y, -x, y - CORNER)
  outline.lineTo(-x, -y + CORNER)
  outline.quadraticCurveTo(-x, -y, -x + CORNER, -y)
  const slot = new THREE.Path()
  slot.absellipse(0, y - 0.2, 0.24, 0.065, 0, Math.PI * 2)
  outline.holes.push(slot)
  return outline
}

function drawn(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const FACE_WIDTH = 1024
const FACE_HEIGHT = Math.round((FACE_WIDTH * CARD_HEIGHT) / CARD_WIDTH)
const MARGIN = 56

function frontFace(photo: HTMLImageElement) {
  return drawn(FACE_WIDTH, FACE_HEIGHT, (context) => {
    const frame = { x: MARGIN, y: 170, width: FACE_WIDTH - MARGIN * 2, height: FACE_WIDTH - 250 }
    context.fillStyle = PAPER
    context.fillRect(0, 0, FACE_WIDTH, FACE_HEIGHT)
    context.save()
    context.beginPath()
    context.roundRect(frame.x, frame.y, frame.width, frame.height, 60)
    context.clip()
    context.drawImage(photo, 0, 0, photo.width, (photo.width * frame.height) / frame.width, frame.x, frame.y, frame.width, frame.height)
    context.restore()
    context.fillStyle = INK
    context.font = '700 124px Outfit'
    context.letterSpacing = '-4px'
    context.fillText('Manoj Kumar', 52, 1096)
    context.fillText('Maharana', 52, 1214)
    context.letterSpacing = '0px'
    context.font = '500 48px Outfit'
    context.fillText('Senior AI Engineer', MARGIN, 1330)
    context.textAlign = 'right'
    context.fillText('Bengaluru', FACE_WIDTH - MARGIN, 1330)
  })
}

function backFace() {
  return drawn(FACE_WIDTH, FACE_HEIGHT, (context) => {
    context.fillStyle = CORAL
    context.fillRect(0, 0, FACE_WIDTH, FACE_HEIGHT)
    context.fillStyle = PAPER
    context.font = '700 150px Outfit'
    context.letterSpacing = '-5px'
    ;['If found,', 'return to', 'nearest', 'keyboard.'].forEach((line, i) => context.fillText(line, MARGIN, 430 + i * 150))
    context.letterSpacing = '0px'
    context.font = '500 48px Outfit'
    context.fillText('github.com/mkmah', MARGIN, FACE_HEIGHT - 80)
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

function clasp(envMap: THREE.Texture) {
  const steel = new THREE.MeshStandardMaterial({ color: '#d8d8e0', metalness: 1, roughness: 0.22, envMap, envMapIntensity: 0.8 })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 12, 40), steel)
  ring.position.y = CARD_HEIGHT / 2 - 0.08
  ring.rotation.y = Math.PI / 2
  const clip = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 16), steel)
  clip.position.y = CARD_HEIGHT / 2 + 0.16
  return new THREE.Group().add(ring, clip)
}

function strap(envMap: THREE.Texture) {
  const map = drawn(512, 64, (context) => {
    context.fillStyle = CORAL
    context.fillRect(0, 0, 512, 64)
    context.fillStyle = PAPER
    context.font = '600 36px Outfit'
    context.fillText('manoj maharana', 24, 44)
    context.fillText('ai engineer', 312, 44)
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
