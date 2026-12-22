import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type TintedPart = [THREE.BufferGeometry, string]

// Merge parts into one vertex-colored geometry, so each object costs one draw call.
export function bake(parts: TintedPart[]) {
  return mergeGeometries(parts.map(([source, hex]) => {
    const geometry = source.index ? source.toNonIndexed() : source
    const color = new THREE.Color(hex)
    const values = new Float32Array(geometry.getAttribute('position').count * 3)
    for (let i = 0; i < values.length; i += 3) color.toArray(values, i)
    return geometry.setAttribute('color', new THREE.BufferAttribute(values, 3))
  }))
}

export const clamp = (value: number) => Math.min(1, Math.max(0, value))

// Smooth 0–1 transition while value moves between start and end.
export function ramp(value: number, start: number, end: number) {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

// Read evenly spaced keyframes with eased movement between them.
export function keyframe(value: number, frames: number[]) {
  const index = Math.min(frames.length - 2, Math.max(0, Math.floor(value)))
  return frames[index] + (frames[index + 1] - frames[index]) * ramp(value, index, index + 1)
}
