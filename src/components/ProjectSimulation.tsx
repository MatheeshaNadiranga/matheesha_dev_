import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bake, type TintedPart } from '@/lib/scene'
import { Glow, Solids, type SimulationClock } from './ScenePrimitives'

const { PI, sin, cos, abs, floor, max, min, exp } = Math
const tau = PI * 2
const white = new THREE.Color('#ffffff')
const steel = new THREE.Color('#8fa9c2')
const amber = new THREE.Color('#ffb648')
const red = new THREE.Color('#ff5870')
const blue = new THREE.Color('#419dff')
const green = new THREE.Color('#62ffb0')
const night = new THREE.Color('#0a2038')
const fract = (n: number) => n - floor(n)
const hash = (n: number) => fract(sin(n * 127.1 + 11.7) * 43758.5453)
const fade = (u: number) => sin(PI * u)

// A quiet sleep period followed by a short burst of activity.
function wake(time: number) {
  const second = time % 5
  return min(1, max(0, min(second / .25, (2.1 - second) / .5)))
}

function arc(point: THREE.Vector3, from: number[], to: number[], height: number, u: number) {
  point.set(
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u + fade(u) * height,
    from[2] + (to[2] - from[2]) * u,
  )
}

type SimProps = { clock: SimulationClock; accent: THREE.Color; wire: boolean }

// Data packets follow the same routes as the copper traces on the board.
function TracePulses({ clock, accent, index }: SimProps & { index: number }) {
  const tail = 4
  return <Glow clock={clock} count={32 * tail} place={(point, i, time, color) => {
    const trace = floor(i / tail)
    const row = trace % 16
    const side = trace < 16 ? -1 : 1
    const seed = hash(trace)
    const travel = fract(time * (.22 + seed * .2) + seed * 9) - (i % tail) * .026
    if (travel < 0) return 0
    const distance = (seed > .5 ? travel : 1 - travel) * 2.04
    const z = (row - 7.5) * .13
    const elbow = 1.15 + (row % 4) * .09
    const jog = min(1, max(0, (distance - elbow) / .22))
    point.set(side * distance, .175, z + Math.sign(z) * .22 * jog)
    color.copy(row % 3 ? accent : amber)
    const activity = index === 7 ? wake(time) : 1
    return (.19 - (i % tail) * .035) * activity
  }} />
}

function HoloBase({ clock, accent }: SimProps) {
  return <>
    <Solids glow clock={clock} count={64} place={(tick, i, time, color) => {
      const angle = tau * i / 64 + time * .12
      const lit = max(0, cos(angle * 2 - time * 1.9)) ** 6
      tick.position.set(cos(angle) * 2.86, -.72, sin(angle) * 2.02)
      tick.rotation.y = -angle
      tick.scale.set(i % 8 ? .5 : 1, 1, 1)
      color.copy(accent).multiplyScalar(.16 + lit * .84)
    }}>
      <boxGeometry args={[.19, .012, .026]} />
    </Solids>
    <Solids glow clock={clock} count={2} place={(ring, i, time, color) => {
      ring.position.y = -.72
      ring.rotation.x = PI / 2
      ring.scale.set(i ? 2.66 : 3.02, i ? 1.86 : 2.16, 1)
      color.copy(accent).multiplyScalar(.23 + .08 * sin(time * 2 + i * 2))
    }}>
      <torusGeometry args={[1, .006, 4, 96]} />
    </Solids>
  </>
}

function relay(i: number, time: number) {
  return fract((floor(time * 2.2) - i * 2) / 12) < .5
}

function Relays({ clock, accent, wire }: SimProps) {
  const seat = (i: number) => [(i < 3 ? -1 : 1) * 1.19, .8, (i % 3 - 1) * .64]
  return <>
    <Solids clock={clock} wire={wire} count={6} place={(arm, i, time, color) => {
      const [x, y, z] = seat(i)
      const active = relay(i, time)
      arm.position.set(x, y + (active ? 0 : .055), z)
      arm.rotation.z = active ? 0 : (i < 3 ? -.24 : .24)
      color.copy(active ? accent : steel)
    }}>
      <boxGeometry args={[.42, .055, .3]} />
    </Solids>
    <Glow clock={clock} count={16} place={(point, i, time, color) => {
      if (i < 6) {
        const [x, y, z] = seat(i)
        point.set(x, y + .1, z)
        color.copy(accent)
        return relay(i, time) ? .72 : 0
      }
      const output = i - 6
      point.set(output < 5 ? -2 : 2, .8, (output % 5 - 2) * .412)
      const active = relay((output < 5 ? 0 : 3) + output % 3, time)
      color.copy(active ? green : amber)
      return active ? .36 : .17
    }} />
    <Glow clock={clock} count={54} place={(point, i, time, color) => {
      const channel = floor(i / 9)
      if (!relay(channel, time)) return 0
      const u = fract(time * .9 + (i % 9) / 9)
      arc(point, [0, .85, 0], seat(channel), .75, u)
      color.copy(accent)
      return .2 * fade(u) + .05
    }} />
  </>
}

function Heat({ clock }: SimProps) {
  return <Glow clock={clock} count={22} place={(point, i, time, color) => {
    const u = fract(time * (.2 + hash(i) * .16) + hash(i + 40))
    point.set((hash(i + 80) - .5) * .95 + sin(time * 2 + i) * .06, .92 + u * 1.15, (hash(i + 120) - .5) * .95)
    color.copy(amber).lerp(red, u)
    return fade(u) * .19
  }} />
}

function Dials({ clock, accent }: SimProps) {
  return <Solids glow clock={clock} count={3} place={(needle, i, time, color) => {
    needle.position.set(1.92, .82, (i - 1) * .76)
    needle.rotation.y = sin(time * (.5 + i * .23) + i * 2) * 2.2
    color.copy(accent)
  }}>
    <boxGeometry args={[.045, .03, .33]} />
  </Solids>
}

// Every row is an older copy of the live signal. The displacement runs entirely on the GPU.
function SignalHistory({ clock, accent }: SimProps) {
  const lines = useRef<THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>>(null!)
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uPower: { value: 0 }, uTint: { value: accent },
  }), [accent])
  const positions = useMemo(() => {
    const values: number[] = []
    for (let row = 0; row < 24; row++) {
      for (let column = 0; column < 90; column++) {
        for (const end of [column, column + 1]) values.push((end / 90 - .5) * 2.25, 0, row / 23)
      }
    }
    return new Float32Array(values)
  }, [])
  useFrame(() => {
    const values = lines.current.material.uniforms
    values.uTime.value = clock.current.time
    values.uPower.value = clock.current.power
  })
  return <lineSegments ref={lines} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
      vertexShader={`
        uniform float uTime;
        uniform float uPower;
        varying float vHeight;
        varying float vAge;
        void main() {
          vAge = position.z;
          float t = uTime - vAge * 2.4;
          float envelope = exp(-pow(position.x * 1.5 - sin(t * 0.9) * 0.6, 2.0));
          float carrier = sin(position.x * 9.0 - t * 4.0) * 0.6 + sin(position.x * 17.0 + t * 2.6) * 0.25;
          vHeight = abs(carrier) * envelope;
          vec3 p = vec3(position.x + 0.14, 0.78 + vHeight * 1.05 * uPower, 0.78 - vAge * 1.56);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `}
      fragmentShader={`
        uniform vec3 uTint;
        uniform float uPower;
        varying float vHeight;
        varying float vAge;
        void main() {
          vec3 color = mix(uTint, vec3(1.0, 0.45, 0.85), smoothstep(0.15, 0.75, vHeight));
          gl_FragColor = vec4(color, uPower * mix(1.0, 0.25, vAge) * (0.35 + vHeight));
          #include <colorspace_fragment>
        }
      `} />
  </lineSegments>
}

const sunAngle = (time: number) => .72 * sin(time * .45)

function Solar({ clock, wire }: SimProps) {
  const panel = useRef<THREE.Group>(null!)
  const sun = useRef<THREE.Mesh>(null!)
  const center = [-1.4, 1.3, -.1]
  useFrame(() => {
    const { time, power } = clock.current
    const angle = sunAngle(time)
    panel.current.rotation.z = -angle
    panel.current.scale.setScalar(max(.001, power))
    sun.current.position.set(center[0] + sin(angle) * 1.4, center[1] + cos(angle) * 1.15, -.45)
    sun.current.scale.setScalar(max(.001, power))
  })
  return <>
    <mesh position={[-1.4, .83, -.1]}>
      <cylinderGeometry args={[.055, .09, .9, 14]} />
      <meshPhongMaterial color="#8fa9c2" wireframe={wire} />
    </mesh>
    <group ref={panel} position={[-1.4, 1.3, -.1]}>
      <mesh>
        <boxGeometry args={[1.58, .06, 1.1]} />
        <meshPhongMaterial color="#9eb6cc" wireframe={wire} />
      </mesh>
      <Solids matte clock={clock} wire={wire} count={24} place={(cell, i, time, color) => {
        const column = i % 6
        cell.position.set((column - 2.5) * .25, .045, (floor(i / 6) - 1.5) * .255)
        const shine = max(0, sin(time * 2.2 - column * .55 - floor(i / 6) * .4)) ** 8
        color.set('#0c3c96').lerp(blue, shine * .8)
      }}>
        <boxGeometry args={[.225, .03, .23]} />
      </Solids>
    </group>
    <mesh ref={sun}>
      <sphereGeometry args={[.17, 20, 14]} />
      <meshBasicMaterial color="#ffe28c" toneMapped={false} />
    </mesh>
    <Glow clock={clock} count={93} place={(point, i, time, color) => {
      const angle = sunAngle(time)
      const x = center[0] + sin(angle) * 1.4
      const y = center[1] + cos(angle) * 1.15
      color.copy(amber)
      if (i === 0) {
        point.set(x, y, -.45)
        return 1.25 + .1 * sin(time * 3)
      }
      if (i < 31) {
        const u = fract(time * .7 + hash(i))
        const across = (hash(i + 50) - .5) * 1.4
        arc(point, [x, y, -.45], [
          center[0] + across * cos(angle), center[1] - across * sin(angle), (hash(i + 90) - .5) * .9,
        ], 0, u)
        return .15 * fade(u) + .03
      }
      color.copy(blue).lerp(green, hash(i) * .7)
      if (i < 43) {
        const u = fract(time * .6 + i / 12)
        arc(point, [-1.4, 1.2, -.1], [-.5, .8, 0], .3, u)
        return .23
      }
      if (i < 73) {
        // Magnetic flux winding around the inductor core.
        const turn = (i - 43) / 30 * tau + time * .9
        const coil = turn * 6 + time * 2
        const radius = .6 + cos(coil) * .32
        point.set(cos(turn) * radius, .51 + sin(coil) * .32, sin(turn) * radius)
        return .18
      }
      const terminal = (i - 73) % 5 - 2
      const u = fract(time * .65 + hash(i))
      arc(point, [.62, .75, 0], [2, .78, terminal * .412], .45, u)
      color.copy(green)
      return .21 * fade(u) + .04
    }} />
  </>
}

const rotorAngle = (time: number) => time * 1.25 + .4 * sin(time * .4)
const commutation = [1, 1, 0, -1, -1, 0]

// 12 slots and 8 poles: four electrical turns per mechanical turn.
function coilCurrent(tooth: number, time: number) {
  const sector = floor((rotorAngle(time) * 4 + PI / 6) / (PI / 3)) + 2
  return commutation[(sector + [0, 4, 2][tooth % 3]) % 6]
}

function Motor({ clock, accent, wire }: SimProps) {
  const rotor = useMemo(() => {
    const parts: TintedPart[] = [
      [new THREE.CylinderGeometry(.37, .37, .36, 32).translate(0, .66, 0), '#2a3c56'],
      [new THREE.CylinderGeometry(.065, .065, 1.1, 16).translate(0, 1, 0), '#d6e8f8'],
      [new THREE.CylinderGeometry(.15, .17, .13, 24).translate(0, 1.5, 0), '#f8ba53'],
    ]
    for (let pole = 0; pole < 8; pole++) {
      parts.push([
        new THREE.BoxGeometry(.12, .38, .28).translate(.4, .66, 0).rotateY(-pole * PI / 4),
        pole % 2 ? '#3f8dff' : '#ff4b62',
      ])
    }
    for (let blade = 0; blade < 3; blade++) {
      parts.push([
        new THREE.BoxGeometry(.72, .018, .15).rotateX(.38).translate(.44, 1.5, 0).rotateY(blade * tau / 3),
        '#bfe4f5',
      ])
    }
    return bake(parts)
  }, [])
  useEffect(() => () => rotor.dispose(), [rotor])
  return <>
    <Solids clock={clock} wire={wire} geometry={rotor} count={1} place={(item, _, time) => {
      item.rotation.y = -rotorAngle(time)
    }} />
    <Solids clock={clock} wire={wire} count={12} place={(coil, i, time, color) => {
      const angle = i * tau / 12
      const current = coilCurrent(i, time)
      coil.position.set(cos(angle) * .73, .64, sin(angle) * .73)
      coil.rotation.y = -angle
      color.set('#c56b2e')
      if (current) color.lerp(current > 0 ? red : blue, .75)
    }}>
      <boxGeometry args={[.25, .35, .23]} />
    </Solids>
    <Glow clock={clock} count={42} place={(point, i, time, color) => {
      if (i < 12) {
        const angle = i * tau / 12
        const current = coilCurrent(i, time)
        point.set(cos(angle) * .75, .88, sin(angle) * .75)
        color.copy(current > 0 ? red : blue)
        return abs(current) * .52
      }
      const phase = i % 3
      const current = coilCurrent(phase, time)
      const travel = fract(time * 1.1 + floor(i / 3) / 10)
      arc(point, [-1.45, .45, (phase - 1) * .22], [-.76, .85, (phase - 1) * .42], .42,
        current < 0 ? 1 - travel : travel)
      color.copy(accent)
      return abs(current) * .2
    }} />
  </>
}

function RadioWaves({ clock, accent, outward }: SimProps & { outward: boolean }) {
  return <Solids glow clock={clock} count={5} place={(ring, i, time, color) => {
    const u = fract(time * .34 + i / 5)
    const reach = outward ? u : 1 - u
    ring.position.set(-1.98, 1.62 + (outward ? u * .3 : 0), -.76)
    ring.rotation.x = PI / 2
    ring.scale.set(.12 + reach * .78, .12 + reach * .78, 1)
    color.copy(accent).multiplyScalar(fade(u))
  }}>
    <torusGeometry args={[1, .013, 5, 48]} />
  </Solids>
}

const beat = (time: number) => exp(-fract(time * 1.85) * 5)

function Audio({ clock, accent, wire }: SimProps) {
  const cone = useMemo(() => bake([
    [new THREE.CylinderGeometry(.5, .24, .2, 36, 1, true).translate(0, .82, 0), '#445a78'],
    [new THREE.CylinderGeometry(.24, .5, .19, 36, 1, true).scale(-1, 1, 1).translate(0, .82, 0), '#1f2f49'],
    [new THREE.SphereGeometry(.2, 24, 12).scale(1, .6, 1).translate(0, .76, 0), '#c0afff'],
  ]), [])
  const basket = useMemo(() => bake([
    [new THREE.CylinderGeometry(.52, .42, .34, 36).translate(0, .57, 0), '#15233a'],
    [new THREE.TorusGeometry(.55, .055, 10, 48).rotateX(PI / 2).translate(0, .93, 0), '#9fb4d1'],
  ]), [])
  useEffect(() => () => {
    cone.dispose()
    basket.dispose()
  }, [cone, basket])
  return <>
    <Solids clock={clock} wire={wire} geometry={basket} count={1} place={() => {}} />
    <Solids clock={clock} wire={wire} geometry={cone} count={1} place={(item, _, time) => {
      item.position.y = beat(time) * .11
    }} />
    <Solids glow clock={clock} count={4} place={(ring, i, time, color) => {
      const u = fract(time * .4625 + i / 4)
      ring.position.y = 1 + u * 1.1
      ring.rotation.x = PI / 2
      ring.scale.set(.45 + u * .55, .45 + u * .55, 1)
      color.copy(accent).lerp(red, u * .7).multiplyScalar((1 - u) * min(1, u * 8))
    }}>
      <torusGeometry args={[1, .017, 5, 48]} />
    </Solids>
    <Solids clock={clock} wire={wire} count={40} place={(bar, i, time, color) => {
      const band = i % 8
      const depth = floor(i / 8)
      const wave = abs(sin(time * (1.7 + band * .33) + band * 1.9 + depth * .5))
      const level = .06 + (wave * .5 + beat(time) * .38 * (1 - band / 9)) * (1 - depth * .1)
      bar.position.set(1.33 + (depth - 2) * .18, .54 + level / 2, (band - 3.5) * .18)
      bar.scale.y = level
      color.copy(accent).lerp(red, min(1, level * 1.3))
    }}>
      <boxGeometry args={[.125, 1, .125]} />
    </Solids>
    <Glow clock={clock} count={24} place={(point, i, time, color) => {
      const u = fract(time * .55 + i / 12)
      if (i < 12) arc(point, [-1.98, 1.6, -.76], [0, .95, 0], .5, u)
      else arc(point, [0, .95, 0], [1.33, .75, 0], .55, u)
      color.copy(accent)
      return .22 * fade(u) + .04
    }} />
  </>
}

const roadSpeed = 1.75
const steering = (time: number) => sin(time * .8) * .3

function Wheels({ clock, wire }: SimProps) {
  const wheel = useMemo(() => {
    const disc = (radius: number, width: number) => new THREE.CylinderGeometry(radius, radius, width, 32).rotateZ(PI / 2)
    const parts: TintedPart[] = [
      [disc(.57, .42), '#111a27'],
      [disc(.41, .46), '#7e93aa'],
      [disc(.35, .475), '#17243a'],
      [disc(.12, .56), '#f8ba53'],
    ]
    for (let i = 0; i < 18; i++) {
      parts.push([new THREE.BoxGeometry(.44, .07, .1).translate(0, .58, 0).rotateX(i * tau / 18), '#26364d'])
    }
    for (let i = 0; i < 5; i++) {
      parts.push([new THREE.BoxGeometry(.52, .3, .085).translate(0, .23, 0).rotateX(i * tau / 5), '#f8ba53'])
    }
    return bake(parts)
  }, [])
  useEffect(() => () => wheel.dispose(), [wheel])
  return <Solids clock={clock} wire={wire} geometry={wheel} count={4} place={(item, i, time) => {
    const front = i % 2
    item.position.set(i < 2 ? -2.42 : 2.42, -.18, front ? 1.02 : -1.02)
    item.rotation.set(time * roadSpeed / .61, front ? steering(time) : 0, 0, 'YXZ')
  }} />
}

function Road({ clock, accent }: SimProps) {
  return <Solids glow clock={clock} count={39} place={(dash, i, time, color) => {
    const lane = i % 3 - 1
    const z = 2.7 - fract(time * roadSpeed / 5.4 + floor(i / 3) / 13) * 5.4
    dash.position.set(lane * 2.42, -.84, z)
    dash.scale.set(lane ? 1 : 1.8, 1, 1)
    color.copy(lane ? accent : white).multiplyScalar((1 - abs(z) / 2.7) ** .6 * .75)
  }}>
    <boxGeometry args={[.06, .012, .25]} />
  </Solids>
}

function Sonar({ clock, accent, wire }: SimProps) {
  const period = 1.8
  return <>
    <Solids glow clock={clock} count={6} place={(wave, i, time, color) => {
      const u = fract(time / period) * 2 - (i % 3) * .1
      const echo = i > 2
      const travel = echo ? u - 1 : u
      if (travel <= 0 || travel >= 1) {
        wave.scale.setScalar(0)
        return
      }
      const radius = .12 + travel * .95
      wave.position.set(0, .7, echo ? 2.7 : 1.68)
      wave.rotation.set(PI / 2, 0, (echo ? -PI / 2 : PI / 2) - .65)
      wave.scale.set(radius, radius, 1)
      color.copy(echo ? red : accent).multiplyScalar(1 - travel * .55)
    }}>
      <torusGeometry args={[1, .021, 6, 30, 1.3]} />
    </Solids>
    <Solids clock={clock} wire={wire} count={15} place={(brick, i, time, color) => {
      const hit = exp(-fract(time / period - .5) * 7)
      const course = floor(i / 3)
      brick.position.set((i % 3 - 1 + (course % 2 ? .25 : -.25)) * .4, -.7 + course * .27, 2.8)
      color.set('#4d6581').lerp(red, hit * .9)
    }}>
      <boxGeometry args={[.375, .255, .16]} />
    </Solids>
    <Glow clock={clock} count={2} place={(point, i, time, color) => {
      const flash = exp(-fract(time / period + (i ? .5 : 0)) * 5)
      point.set(i ? .5 : -.5, .68, 1.72)
      color.copy(i ? red : accent)
      return .22 + flash * .6
    }} />
  </>
}

function nodePosition(i: number, time: number) {
  const angle = i * tau / 6 + time * .24
  return [cos(angle) * 2.35, 1.35 + sin(angle * 2 + time * .5) * .22, sin(angle) * 1.55]
}

function Network({ clock, accent, wire }: SimProps) {
  const globe = useRef<THREE.Mesh>(null!)
  const lines = useRef<THREE.LineSegments>(null!)
  const segments = useMemo(() => new Float32Array(6 * 6), [])
  useFrame(() => {
    const { time, power } = clock.current
    globe.current.rotation.set(.3, time * .55, 0)
    globe.current.scale.setScalar(max(.001, power))
    const { position } = lines.current.geometry.attributes
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = nodePosition(i, time)
      position.setXYZ(i * 2, 0, 1.22, 0)
      position.setXYZ(i * 2 + 1, x * power, 1.22 + (y - 1.22) * power, z * power)
    }
    position.needsUpdate = true
  })
  return <>
    <mesh ref={globe} position={[0, 1.22, 0]}>
      <icosahedronGeometry args={[.52, 2]} />
      <meshBasicMaterial color={accent} wireframe transparent opacity={.36} depthWrite={false}
        blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    <lineSegments ref={lines} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[segments, 3]} /></bufferGeometry>
      <lineBasicMaterial color={accent} transparent opacity={.4} depthWrite={false}
        blending={THREE.AdditiveBlending} toneMapped={false} />
    </lineSegments>
    <Solids clock={clock} wire={wire} count={6} place={(node, i, time, color) => {
      const [x, y, z] = nodePosition(i, time)
      node.position.set(x, y, z)
      node.rotation.set(time * .8 + i, time * 1.1, 0)
      color.copy(i % 2 ? accent : green)
    }}>
      <octahedronGeometry args={[.17]} />
    </Solids>
    <Glow clock={clock} count={73} place={(point, i, time, color) => {
      color.copy(accent)
      if (i === 0) {
        point.set(0, 1.22, 0)
        return .95 + .14 * sin(time * 2.5)
      }
      if (i < 25) {
        const node = i % 6
        const travel = fract(time * .5 + hash(i))
        const [x, y, z] = nodePosition(node, time)
        arc(point, [x, y, z], [0, 1.22, 0], 0, i % 4 ? travel : 1 - travel)
        color.copy(i % 4 ? green : amber)
        return .23 * fade(travel)
      }
      const height = 1 - 2 * (i - 24.5) / 48
      const radius = Math.sqrt(1 - height * height) * .55
      const angle = i * 2.399 + time * .55
      point.set(cos(angle) * radius, 1.22 + height * .55, sin(angle) * radius)
      return .07 + .05 * sin(time * 3 + i)
    }} />
  </>
}

const charge = (time: number) => .18 + .8 * (.5 - .5 * cos(time * .55))

function Battery({ clock, accent }: SimProps) {
  return <>
    <Solids glow clock={clock} count={18} place={(ring, i, time, color) => {
      const step = floor(i / 2)
      const level = charge(time) * 9 - step
      ring.position.set(.32 + (step - 4) * .235, .6, i % 2 ? .44 : -.44)
      ring.rotation.y = PI / 2
      color.copy(level > 2.5 || charge(time) > .4 ? accent : red)
        .multiplyScalar(.06 + min(1, max(0, level)) * .94)
    }}>
      <torusGeometry args={[.398, .027, 6, 32]} />
    </Solids>
    <Glow clock={clock} count={44} place={(point, i, time, color) => {
      const cell = i % 2 ? .44 : -.44
      const u = fract(time * .22 + floor(i / 2) / 22)
      const angle = u * tau * 3 + time
      point.set(1.75 - u * 2.55, .6 + sin(angle) * .5, cell + cos(angle) * .5)
      color.copy(green).lerp(blue, u * .7)
      return .17 * fade(u)
    }} />
  </>
}

function WakeSignal({ clock, accent }: SimProps) {
  return <>
    <Glow clock={clock} count={1} place={(point, _, time, color) => {
      point.set(-1.45, .5, 0)
      color.copy(wake(time) > .1 ? accent : blue)
      return .32 + .1 * sin(time * 1.5) + wake(time) * 1.05
    }} />
    <Solids glow clock={clock} count={3} place={(ring, i, time, color) => {
      const u = fract(time * .8 + i / 3)
      ring.position.set(-1.45, .43 + u * .5, 0)
      ring.rotation.x = PI / 2
      ring.scale.set(.3 + u * .8, .3 + u * .8, 1)
      color.copy(accent).multiplyScalar((1 - u) * wake(time))
    }}>
      <torusGeometry args={[1, .016, 5, 40]} />
    </Solids>
  </>
}

const glyphs: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
}
const message = 'MATHEESHA'
const columns = 26
const rows = 17

function pixelLevel(column: number, row: number, time: number) {
  const local = time - (column + row) * .018
  const scene = floor(max(0, local) / 6) % 3
  if (scene === 0) {
    // Scroll the owner's name through the raised pixels.
    const position = column - columns + floor((max(0, time) % 6) * 14.5)
    const letter = message[floor(position / 6)]
    if (position >= 0 && letter && row >= 5 && row < 12) {
      return glyphs[letter][row - 5][position % 6] === '1' ? 1 : .05
    }
    return row === 2 || row === 14 ? .3 + .3 * sin(column * .7 - time * 5) : .04
  }
  if (scene === 1) {
    const distance = Math.hypot(column - 12.5, row - 8)
    return (.5 + .5 * sin(distance * .85 - time * 4.6)) * exp(-distance * .06)
  }
  const height = 3 + 11 * abs(sin(floor(column / 2) * .8 + time * 1.4) * cos(floor(column / 2) * .37 - time * .8))
  return rows - row < height ? .3 + .7 * (rows - row) / rows : .04
}

function PixelDisplay({ clock, accent, wire }: SimProps) {
  return <Solids clock={clock} wire={wire} count={columns * rows} place={(pixel, i, time, color) => {
    const column = i % columns
    const row = floor(i / columns)
    const level = pixelLevel(column, row, time)
    const height = .025 + level * .2
    pixel.position.set(.14 + (column - 12.5) * .09, .69 + height / 2, (row - 8) * .098)
    pixel.scale.y = height
    color.copy(night).lerp(accent, level)
    if (level > .8) color.lerp(white, (level - .8) * 1.6)
  }}>
    <boxGeometry args={[.074, 1, .08]} />
  </Solids>
}

type Props = {
  index: number
  layer: number
  accent: string
  wire: boolean
  clock: SimulationClock
}

// Mounted inside each exploding layer, so moving effects stay attached to their hardware.
export default function ProjectSimulation({ index, layer, accent, wire, clock }: Props) {
  const color = useMemo(() => new THREE.Color(accent), [accent])
  const props = { clock, accent: color, wire }
  if (layer === 0) return index === 5 ? <Road {...props} /> : <HoloBase {...props} />
  if (layer === 1) return <TracePulses {...props} index={index} />
  if (layer === 2) {
    if (index === 0) return <Relays {...props} />
    if (index === 1 || index === 8) return <Dials {...props} />
    if (index === 5) return <Wheels {...props} />
    if (index === 7) return <WakeSignal {...props} />
    return null
  }
  switch (index) {
    case 0: return <Heat {...props} />
    case 1: return <SignalHistory {...props} />
    case 2: return <Solar {...props} />
    case 3: return <Motor {...props} />
    case 4: return <><RadioWaves {...props} outward={false} /><Audio {...props} /></>
    case 5: return <Sonar {...props} />
    case 6: return <><RadioWaves {...props} outward /><Network {...props} /></>
    case 7: return <Battery {...props} />
    default: return <PixelDisplay {...props} />
  }
}
