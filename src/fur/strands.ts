import * as THREE from 'three'
import { fragmentShader, GROUPS, LAYERS, TEXTURE_WIDTH, TONES, vertexShader } from './shader'

export type Vec3 = [number, number, number]

export type Coat = Float32Array
export const STRIDE = 12
export const PART = {
  root: 0,
  length: 3,
  normal: 4,
  tone: 7,
  comb: 8,
  group: 11,
}
export const packGroup = (group: number, width: number) => group + Math.min(0.98, (width - 1) / 8)

export class Strands {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>
  readonly uniforms
  private readonly spacing: number[]
  private readonly textures: THREE.DataTexture[]
  private readonly blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  private readonly rows: number
  private share = 1

  constructor(
    readonly count: number,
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
      uCardAt: { value: new THREE.Vector2() },
      uCardShade: { value: 0 },
      uCardHalfHeight: { value: 1 },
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

  finish(shape: number, spacing: number, renderer: THREE.WebGLRenderer) {
    this.spacing[shape] = spacing
    const texture = this.textures[shape]
    texture.needsUpdate = true
    renderer.initTexture(texture)
    texture.image = { width: texture.image.width, height: texture.image.height, data: null } as unknown as typeof texture.image
  }

  show(from: number, to: number, morph: number) {
    const { uFromShape, uToShape, uFromWidth, uToWidth, uMorph } = this.uniforms
    uFromShape.value = this.textures[from]
    uToShape.value = this.textures[to]
    const width = 0.5 / Math.sqrt(this.share)
    uFromWidth.value = this.spacing[from] * width
    uToWidth.value = this.spacing[to] * width
    uMorph.value = morph
  }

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
