import * as THREE from 'three'
import type { Form } from './forms'

const SHADOW_PADDING = 0.3
const SHADOW_PIXELS = 150

/** A soft shadow that lies behind a shape. */
export function shadowPlane() {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false })
  )
  plane.renderOrder = -1
  plane.visible = false
  return plane
}

export function castShadow(plane: ReturnType<typeof shadowPlane>, forms: Form[], width: number, height: number) {
  const sheet = () => {
    const canvas = document.createElement('canvas')
    canvas.width = (width + SHADOW_PADDING * 2) * SHADOW_PIXELS
    canvas.height = (height + SHADOW_PADDING * 2) * SHADOW_PIXELS
    return { canvas, context: canvas.getContext('2d')! }
  }
  const sharp = sheet()
  sharp.context.setTransform(SHADOW_PIXELS, 0, 0, -SHADOW_PIXELS, sharp.canvas.width / 2, sharp.canvas.height / 2)
  for (const form of forms) form.shadow?.(sharp.context)
  // Blur the finished picture once. A filter set while drawing blurs every single shape, and thousands of them kill the GPU.
  const { canvas, context } = sheet()
  // Safari ignores a canvas filter, so the blur comes from the shadow of a picture that itself falls outside the sheet.
  context.shadowColor = '#000'
  context.shadowBlur = SHADOW_PIXELS * 0.055 * 2
  context.shadowOffsetX = canvas.width
  context.drawImage(sharp.canvas, -canvas.width, 0)
  plane.material.map?.dispose()
  plane.material.map = new THREE.CanvasTexture(canvas)
  plane.material.needsUpdate = true
  plane.scale.set(width + SHADOW_PADDING * 2, height + SHADOW_PADDING * 2, 1)
}
