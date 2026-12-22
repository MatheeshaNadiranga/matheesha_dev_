import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useMotionValueEvent, type MotionValue } from 'framer-motion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bake, ramp, type TintedPart } from '@/lib/scene'
import { Glow, Solids } from './ScenePrimitives'

const { PI, sin, cos, abs, min, exp, floor } = Math
const tau = PI * 2
const fract = (n: number) => n - floor(n)
const tints = ['#37e0ff', '#b98cff', '#5aa2ff', '#4ff0a5'].map(hex => new THREE.Color(hex))
const turn = tau * .29
const drop = 2.7
const spread = 1.15

// The path winds down past four platforms, one for each timeline entry.
function helix(step: number, radius = spread, target = new THREE.Vector3()) {
  return target.set(sin(step * turn) * radius, -step * drop, cos(step * turn) * radius)
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 2, min(w, h, d) * .18).translate(x, y, z)
const rod = (r: number, h: number, x = 0, y = 0, z = 0) =>
  new THREE.CylinderGeometry(r, r, h, 28).translate(x, y, z)

function circuitBoard() {
  const parts: TintedPart[] = [
    [box(1.5, .07, 1.05), '#08606a'], [box(.44, .1, .44, 0, .08), '#1b2b44'],
    [box(.3, .13, .22, .54, .09, -.3), '#c5d6e4'], [box(.5, .15, .2, -.4, .1, .38), '#0fa18c'],
    [rod(.08, .24, -.55, .15, -.28), '#2b3d55'], [rod(.075, .015, -.55, .275, -.28), '#d8e6f0'],
    [rod(.08, .24, -.34, .15, -.34), '#2b3d55'], [rod(.075, .015, -.34, .275, -.34), '#d8e6f0'],
  ]
  for (let i = 0; i < 6; i++) {
    const at = (i - 2.5) * .07
    for (const side of [-1, 1]) {
      parts.push([box(.026, .03, .3, at, .045, side * .33), '#f1b75b'])
      parts.push([box(.3, .03, .026, side * .33, .045, at), '#f1b75b'])
    }
  }
  return bake(parts)
}

function gear(radius: number, teeth: number, color: string) {
  const parts: TintedPart[] = [[rod(radius, .1), color], [rod(radius * .34, .13), '#e2ecf5']]
  for (let i = 0; i < teeth; i++) {
    parts.push([box(.085, .1, .1, 0, 0, radius + .025).rotateY(tau * i / teeth), color])
  }
  return bake(parts)
}

function codePanel(rows: number[], accent: string) {
  const parts: TintedPart[] = [[box(1.25, .82, .045), '#1b3560'], [box(1.25, .1, .055, 0, .37), '#3a5c8f']]
  rows.forEach((width, i) => {
    const y = .22 - i * .13
    parts.push([box(.12, .045, .02, -.5, y, .035), '#6d86a5'])
    parts.push([box(width, .045, .02, -.38 + width / 2, y, .035), i % 2 ? '#dcecff' : accent])
  })
  return bake(parts)
}

type CareerSceneProps = { progress: MotionValue<number>; cycle: boolean; reduced: boolean }

export default function CareerScene({ progress, cycle, reduced }: CareerSceneProps) {
  const root = useRef<THREE.Group>(null!)
  const stations = useRef<(THREE.Group | null)[]>([])
  const shoulder = useRef<THREE.Group>(null!)
  const elbow = useRef<THREE.Group>(null!)
  const wrist = useRef<THREE.Group>(null!)
  const gears = useRef<THREE.Group>(null!)
  const panels = useRef<THREE.Group>(null!)
  const layers = useRef<THREE.Group>(null!)
  const clock = useRef({ time: 1, power: 1 })
  const step = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  // With reduced motion the canvas only draws on request.
  useMotionValueEvent(progress, 'change', () => {
    if (reduced) invalidate()
  })
  const point = useMemo(() => new THREE.Vector3(), [])
  const shapes = useMemo(() => {
    const steel = '#dbe7f2'
    const violet = '#8d63e6'
    return {
      board: circuitBoard(),
      base: bake([[rod(.3, .12, 0, .06), '#2b3a55'], [rod(.19, .2, 0, .2), violet]]),
      upper: bake([[box(.17, .74, .17, 0, .35), violet], [rod(.13, .24).rotateX(PI / 2), steel],
        [rod(.11, .24).rotateX(PI / 2).translate(0, .7, 0), steel]]),
      fore: bake([[box(.13, .6, .13, 0, .3), '#b79af5'], [rod(.08, .2).rotateX(PI / 2).translate(0, .6, 0), steel]]),
      claw: bake([[box(.26, .06, .1, 0, .06), steel], [box(.045, .2, .08, -.11, .17), steel],
        [box(.045, .2, .08, .11, .17), steel]]),
      large: gear(.34, 14, '#c5a5ff'),
      small: gear(.2, 9, '#73dcff'),
      code: [
        codePanel([.62, .42, .74, .3], '#6bb0ff'),
        codePanel([.4, .7, .34, .56], '#62ecc0'),
        codePanel([.7, .32, .5, .62], '#c39bff'),
      ],
      layer: [
        bake([[box(1.2, .13, .86), '#1d3049']]),
        bake([[box(1.05, .05, .72), '#078068'], [box(.32, .08, .32, 0, .06), '#1b2b44'],
          [box(.2, .1, .16, .34, .07, -.18), '#c5d6e4']]),
        bake([[box(.96, .16, .5, 0, 0, -.04), '#bccbd8']]),
        bake([[box(1.2, .07, .86), '#2a4364'], [box(.94, .03, .6, 0, .045), '#071a2b']]),
      ],
    }
  }, [])
  useEffect(() => () => Object.values(shapes).flat().forEach(shape => shape.dispose()), [shapes])

  useFrame(({ viewport }, delta) => {
    const dt = min(.05, delta)
    if (!reduced) clock.current.time += dt
    const { time } = clock.current
    // Without scroll space beside the timeline, visit each platform in turn.
    const visit = time / 4.5
    const target = !cycle ? Math.round(progress.get() * 3) : reduced ? 0 : floor(visit) % 4
    step.current += (target - step.current) * (reduced ? 1 : 1 - exp(-dt * 3.6))
    const at = step.current
    const scale = min(1.25, viewport.width / 3.3)
    root.current.scale.setScalar(scale)
    root.current.position.y = (at * drop - .25) * scale
    root.current.rotation.set(0, -at * turn + sin(time * .4) * .1, 0)
    stations.current.forEach((station, i) => {
      if (!station) return
      const focus = 1 - ramp(abs(i - at), 0, 1)
      station.scale.setScalar(.62 + focus * .5)
      station.rotation.y = i * turn + sin(time * .5 + i) * .35 - .35
    })
    shoulder.current.rotation.z = .5 + sin(time * 1.1) * .4
    elbow.current.rotation.z = -1.35 + sin(time * 1.1 + 1) * .5
    wrist.current.rotation.z = -.7 - sin(time * 1.1) * .3
    // Meshed gears turn at the inverse ratio of their tooth counts.
    gears.current.children[0].rotation.y = time * .7
    gears.current.children[1].rotation.y = -time * .7 * 14 / 9 + .2
    panels.current.children.forEach((panel, i) => {
      panel.position.y = [.5, .95, .72][i] + sin(time * 1.3 + i * 2) * .06
    })
    const open = .5 - cos(time * .9) * .5
    layers.current.children.forEach((layer, i) => {
      layer.position.y = .1 + i * (.13 + open * .27)
    })
  })

  const material = <meshPhongMaterial vertexColors shininess={60} specular="#5d728c" />
  return <group rotation={[.34, 0, 0]}><group ref={root}>
    {tints.map((tint, i) => {
      const spot = helix(i)
      return (
        <group key={i} position={spot} ref={group => { stations.current[i] = group }}>
          <mesh position={[0, -.1, 0]}>
            <cylinderGeometry args={[1.02, .9, .12, 6]} />
            <meshPhongMaterial color="#0f1e33" shininess={70} specular="#3b5877" />
          </mesh>
          <mesh position={[0, -.035, 0]} rotation={[PI / 2, 0, PI / 6]}>
            <torusGeometry args={[.98, .014, 6, 6]} />
            <meshBasicMaterial color={tint} toneMapped={false} />
          </mesh>
          {i === 0 && <mesh geometry={shapes.board} position={[0, .3, 0]} rotation={[.12, 0, .06]}>{material}</mesh>}
          {i === 1 && <>
            <group position={[-.28, -.02, .05]}>
              <mesh geometry={shapes.base}>{material}</mesh>
              <group ref={shoulder} position={[0, .34, 0]}>
                <mesh geometry={shapes.upper}>{material}</mesh>
                <group ref={elbow} position={[0, .7, 0]}>
                  <mesh geometry={shapes.fore}>{material}</mesh>
                  <group ref={wrist} position={[0, .6, 0]}>
                    <mesh geometry={shapes.claw}>{material}</mesh>
                  </group>
                </group>
              </group>
            </group>
            <group ref={gears}>
              <mesh geometry={shapes.large} position={[.42, .06, -.25]}>{material}</mesh>
              <mesh geometry={shapes.small} position={[.42, .06, .4]}>{material}</mesh>
            </group>
          </>}
          {i === 2 && <group ref={panels}>
            {shapes.code.map((shape, k) => (
              <mesh key={k} geometry={shape} position={[[-.32, .5, .22], [.3, .95, -.3], [.5, .72, .42]][k] as [number, number, number]}
                rotation={[0, [.25, -.1, -.35][k], 0]} scale={[.95, .95, .7][k]}>{material}</mesh>
            ))}
          </group>}
          {i === 3 && <group ref={layers}>
            {shapes.layer.map((shape, k) => <mesh key={k} geometry={shape}>{material}</mesh>)}
          </group>}
        </group>
      )
    })}
    {/* The path lights up to the current platform. */}
    <Solids glow clock={clock} count={150} place={(bead, i, _, color) => {
      const s = -.5 + i / 149 * 4
      helix(s, 1.75, bead.position)
      bead.position.y -= .1
      const lit = 1 - ramp(s, step.current - .05, step.current + .12)
      bead.scale.setScalar(.7 + lit * .5)
      color.copy(tints[Math.max(0, min(3, Math.round(s)))]).multiplyScalar(.16 + lit * .75)
    }}>
      <sphereGeometry args={[.026, 8, 6]} />
    </Solids>
    <Glow clock={clock} count={9} place={(pulse, i, time, color) => {
      const u = fract(time * .12 + i / 9)
      const s = -.5 + u * (step.current + .5)
      helix(s, 1.75, pulse)
      pulse.y -= .1
      color.copy(tints[Math.max(0, min(3, Math.round(s)))])
      return sin(u * PI) * .34
    }} />
    <Glow clock={clock} count={26} place={(spark, i, time, color) => {
      const k = Math.round(step.current)
      const u = fract(time * .25 + i * .618)
      helix(k, spread, point)
      const angle = i * 2.4 + time * .3
      spark.set(point.x + cos(angle) * .92, point.y + u * 1.7, point.z + sin(angle) * .92)
      color.copy(tints[k])
      return sin(u * PI) * .13
    }} />
  </group></group>
}
