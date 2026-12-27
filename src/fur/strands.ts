import * as THREE from 'three'
import { fragmentShader, GROUPS, LAYERS, TEXTURE_WIDTH, TONES, vertexShader } from './shader'

export type Vec3 = [number, number, number]

/** Where one strand grows, and how. */
export interface Strand {
  root: Vec3
  length: number
  normal: Vec3
  /** The way it is combed. Its length is how flat it lies. */
  comb: Vec3
  tone: number
  /** -1 for none. */
  group: number
  /** Up to 8 times the normal width. */
  width: number
}

/** All strands in every shape they can take. Each shape is one texture, so morphing costs the CPU nothing. */
export class Strands {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>
  readonly uniforms
  /** Average distance between strands, per shape. */
  private readonly spacing: number[]
  private readonly textures: THREE.DataTexture[]
  private readonly layerSize: number
  /** The share of strands being drawn. */
  private share = 1

  constructor(
    readonly count: number,
    shapes: number,
    flow: THREE.Texture,
    brush: THREE.Texture
  ) {
    const rows = Math.ceil(count / TEXTURE_WIDTH)
    this.layerSize = TEXTURE_WIDTH * rows
    this.textures = Array.from({ length: shapes }, () => {
      const data = new Uint16Array(this.layerSize * LAYERS * 4)
      return new THREE.DataTexture(data, TEXTURE_WIDTH, rows * LAYERS, THREE.RGBAFormat, THREE.HalfFloatType)
    })
    this.spacing = new Array(shapes).fill(0)

    this.uniforms = {
      uFromShape: { value: this.textures[0] },
      uToShape: { value: this.textures[1] },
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
      uDim: { value: 0 },
      uGroups: { value: new Float32Array(GROUPS) },
      uTones: { value: Array.from({ length: TONES * 2 }, () => new THREE.Color()) },
      uSilk: { value: Array.from({ length: 3 }, () => new THREE.Color()) },
      uCard: { value: new THREE.Vector4(9, 9, 0, 1) },
      uFlowRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uFlowOn: { value: 0 },
      uCut: { value: 0 },
      uRootShade: { value: 0.5 },
      uSheen: { value: 0.05 },
    }
    this.mesh = new THREE.Mesh(
      ribbon(count, 3),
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

  set(shape: number, index: number, strand: Strand) {
    const { root, normal, comb } = strand
    const packedGroup = strand.group + Math.min(0.98, (strand.width - 1) / 8)
    this.write(shape, 0, index, root, strand.length)
    this.write(shape, 1, index, normal, strand.tone)
    this.write(shape, 2, index, comb, packedGroup)
  }

  private write(shape: number, layer: number, index: number, [x, y, z]: Vec3, w: number) {
    const half = THREE.DataUtils.toHalfFloat
    const { data } = this.textures[shape].image
    const at = (layer * this.layerSize + index) * 4
    data[at] = half(x)
    data[at + 1] = half(y)
    data[at + 2] = half(z)
    data[at + 3] = half(w)
  }

  /** Call once per shape, when all its strands are set. */
  finish(shape: number, spacing: number) {
    this.spacing[shape] = spacing
    this.textures[shape].needsUpdate = true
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
