import { useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'

export type SimulationClock = RefObject<{ time: number; power: number }>

const { max } = Math
const white = new THREE.Color('#ffffff')

type SolidsProps = {
  clock: SimulationClock
  count: number
  children?: ReactNode
  geometry?: THREE.BufferGeometry
  glow?: boolean
  wire?: boolean
  matte?: boolean
  onClick?: (event: ThreeEvent<MouseEvent>) => void
  place: (item: THREE.Object3D, i: number, time: number, color: THREE.Color) => void
}

// One draw call for any number of moving parts.
export function Solids({ clock, count, children, geometry, glow, wire, matte, onClick, place }: SolidsProps) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const item = useMemo(() => new THREE.Object3D(), [])
  const color = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const { time, power } = clock.current
    for (let i = 0; i < count; i++) {
      item.position.set(0, 0, 0)
      item.rotation.set(0, 0, 0, 'XYZ')
      item.scale.setScalar(1)
      color.copy(white)
      place(item, i, time, color)
      item.scale.multiplyScalar(power)
      item.updateMatrix()
      mesh.current.setMatrixAt(i, item.matrix)
      mesh.current.setColorAt(i, color)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}
    onClick={onClick}>
    {children}
    {glow
      ? <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      : <meshPhongMaterial vertexColors={Boolean(geometry)} shininess={60}
          specular={matte ? '#0c1a30' : '#6d8096'} wireframe={wire} />}
  </instancedMesh>
}

type GlowProps = {
  clock: SimulationClock
  count: number
  // Writes position and color, then returns the glow diameter in model units.
  place: (point: THREE.Vector3, i: number, time: number, color: THREE.Color) => number
}

export function Glow({ clock, count, place }: GlowProps) {
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null!)
  const uniforms = useMemo(() => ({ uHeight: { value: 400 } }), [])
  const buffers = useMemo(() => ({
    position: new Float32Array(count * 3),
    tint: new Float32Array(count * 3),
    size: new Float32Array(count),
    point: new THREE.Vector3(),
    color: new THREE.Color(),
  }), [count])
  useFrame(({ size, viewport }) => {
    const { time, power } = clock.current
    const { attributes } = points.current.geometry
    const { point, color } = buffers
    for (let i = 0; i < count; i++) {
      color.copy(white)
      const diameter = place(point.set(0, 0, 0), i, time, color)
      attributes.position.setXYZ(i, point.x, point.y, point.z)
      attributes.tint.setXYZ(i, color.r, color.g, color.b)
      attributes.size.setX(i, max(0, diameter) * power)
    }
    attributes.position.needsUpdate = true
    attributes.tint.needsUpdate = true
    attributes.size.needsUpdate = true
    points.current.material.uniforms.uHeight.value = size.height * viewport.dpr
  })
  return <points ref={points} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[buffers.position, 3]} />
      <bufferAttribute attach="attributes-tint" args={[buffers.tint, 3]} />
      <bufferAttribute attach="attributes-size" args={[buffers.size, 1]} />
    </bufferGeometry>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
      vertexShader={`
        uniform float uHeight;
        attribute float size;
        attribute vec3 tint;
        varying vec3 vTint;
        void main() {
          vTint = tint;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * length(modelViewMatrix[0].xyz) * projectionMatrix[1][1] * uHeight * 0.5 / gl_Position.w;
        }
      `}
      fragmentShader={`
        varying vec3 vTint;
        void main() {
          float edge = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
          float core = smoothstep(0.55, 0.9, edge);
          gl_FragColor = vec4(mix(vTint, vec3(1.0), core * 0.65), edge * edge * 0.75 + core * 0.5);
          #include <colorspace_fragment>
        }
      `} />
  </points>
}
