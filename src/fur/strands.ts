import * as THREE from 'three'
import { fragmentShader, GROUPS, LAYERS, TEXTURE_WIDTH, TONES, vertexShader } from './shader'

export type Vec3 = [number, number, number]

/**
 * All strands of one shape, as plain numbers. A strand takes `STRIDE` of them, in the order the shader reads them.
 * As objects they took hundreds of megabytes.
 */
export type Coat = Float32Array
export const STRIDE = 12
/** Where each part of a strand starts. */
export const PART = {
  root: 0,
  length: 3,
  normal: 4,
  tone: 7,
  /** The way it is combed. Its length is how flat it lies. */
  comb: 8,
  /** A whole number for the group, or -1, plus an eighth for every time it is wider than normal. */
  group: 11,
}
/** `width` is up to 8 times the normal width. */
export const packGroup = (group: number, width: number) => group + Math.min(0.98, (width - 1) / 8)

/** All strands in every shape they can take. Each shape is one texture, so morphing costs the CPU nothing. */
export class Strands {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>
  readonly uniforms
  /** Average distance between strands, per shape. */
  private readonly spacing: number[]
  private readonly textures: THREE.DataTexture[]
  /** Stands in for a shape that isn't grown yet. */
  private readonly blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  private readonly rows: number
  /** The share of strands being drawn. */
  private share = 1

  constructor(
    readonly count: number,
    /** Straight pieces in one strand. */
    pieces: number,
    shapes: number,
    flow: THREE.Texture,
    brush: THREE.Texture
  ) {
    const rows = Math.ceil(count / TEXTURE_WIDTH)
    this.rows = rows
    this.textures = new Array(shapes).fill(this.blank)
    this.spacing = new Array(shapes).fill(0)

    this.uniforms = {
      uFromShape: { value: this.blank as THREE.Texture },
      uToShape: { value: this.blank as THREE.Texture },
      uRows: { value: rows },
      uBrush: { value: brush },
      uFlow: { value: flow },
      uFromMatrix: { value: new THREE.Matrix4() },
      uToMatrix: { value: new THREE.Matrix4() },
      uMorph: { value: 0 },
      uFromWidth: { value: 0.004 },
      uToWidth: { value: 0.004 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uWind: { value: 0.26 },
      uIntro: { value: 1 },
      uWave: { value: 0 },
      uGroups: { value: new Float32Array(GROUPS) },
      uTones: { value: Array.from({ length: TONES * 2 }, () => new THREE.Color()) },
      uSilk: { value: Array.from({ length: 3 }, () => new THREE.Color()) },
      uCard: { value: new THREE.Vector4(9, 9, 0, 1) },
      uFlowRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uFieldUp: { value: 0 },
      uFlowOn: { value: 0 },
      uCut: { value: 0 },
      uRootShade: { value: 0.5 },
      uSheen: { value: 0.05 },
    }
    this.mesh = new THREE.Mesh(
      ribbon(count, pieces),
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader,
        fragmentShader,
        uniforms: this.uniforms,
        side: THREE.DoubleSide,
      })
    )
    this.mesh.frustumCulled = false
  }

  /** Makes room for a shape. */
  begin(shape: number) {
    if (this.textures[shape] !== this.blank) this.textures[shape].dispose()
    const height = this.rows * LAYERS
    const data = new Uint16Array(TEXTURE_WIDTH * height * 4)
    this.textures[shape] = new THREE.DataTexture(data, TEXTURE_WIDTH, height, THREE.RGBAFormat, THREE.HalfFloatType)
  }

  set(shape: number, index: number, coat: Coat) {
    const { data } = this.textures[shape].image
    for (let layer = 0; layer < LAYERS; layer++) {
      const from = index * STRIDE + layer * 4
      const to = (layer * this.rows * TEXTURE_WIDTH + index) * 4
      for (let i = 0; i < 4; i++) data[to + i] = THREE.DataUtils.toHalfFloat(coat[from + i])
    }
  }

  /** Call once per shape, when all its strands are set. The GPU gets its own copy, so ours can go. */
  finish(shape: number, spacing: number, renderer: THREE.WebGLRenderer) {
    this.spacing[shape] = spacing
    const texture = this.textures[shape]
    texture.needsUpdate = true
    renderer.initTexture(texture)
    texture.image = { width: texture.image.width, height: texture.image.height, data: null } as unknown as typeof texture.image
  }

  /** The two shapes to draw between. */
  show(from: number, to: number, morph: number) {
    const { uFromShape, uToShape, uFromWidth, uToWidth, uMorph } = this.uniforms
    uFromShape.value = this.textures[from]
    uToShape.value = this.textures[to]
    const width = 0.5 / Math.sqrt(this.share)
    uFromWidth.value = this.spacing[from] * width
    uToWidth.value = this.spacing[to] * width
    uMorph.value = morph
  }

  /** Draws fewer, wider strands. They are shuffled, so every shape thins evenly. */
  thin(share: number) {
    this.share = share
    this.mesh.geometry.instanceCount = Math.round(this.count * share)
  }

  dispose() {
    for (const texture of this.textures) texture.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

/** One strand as a strip of quads, drawn `count` times. */
function ribbon(count: number, segments: number) {
  const geometry = new THREE.InstancedBufferGeometry()
  const positions: number[] = []
  const index: number[] = []
  for (let i = 0; i <= segments; i++) {
    positions.push(-1, i / segments, 0, 1, i / segments, 0)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.instanceCount = count
  return geometry
}
