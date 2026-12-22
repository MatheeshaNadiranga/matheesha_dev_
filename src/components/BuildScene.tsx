import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MotionValue } from 'framer-motion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bake, clamp, keyframe, ramp, type TintedPart } from '@/lib/scene'
import { Glow, Solids } from './ScenePrimitives'

const { PI, sin, cos, floor, max, min, exp } = Math
const tau = PI * 2
const fract = (n: number) => n - floor(n)
const cyan = new THREE.Color('#4fe9ff')
const gold = new THREE.Color('#ffc35c')
const green = new THREE.Color('#61ffb2')

type Point = [number, number]
type Path = Point[]

function pointOn(path: Path, amount: number): Point {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
  let rest = amount * lengths.reduce((sum, length) => sum + length, 0)
  for (let i = 0; i < lengths.length; i++) {
    if (rest <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? min(1, rest / lengths[i]) : 0
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]
    }
    rest -= lengths[i]
  }
  return path[0]
}

// Flat strips with a drawing order baked in, so one uniform draws every line on the GPU.
function strips(paths: Path[], width: number, overlap: number) {
  const positions: number[] = []
  const orders: number[] = []
  paths.forEach((path, index) => {
    const start = index / paths.length * (1 - overlap)
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i]
      const [bx, bz] = path[i + 1]
      const length = Math.hypot(bx - ax, bz - az) || 1
      const dx = (bx - ax) / length * width / 2
      const dz = (bz - az) / length * width / 2
      const from = start + overlap * i / (path.length - 1)
      const to = start + overlap * (i + 1) / (path.length - 1)
      const corners = [
        [ax - dx - dz, az - dz + dx, from], [ax - dx + dz, az - dz - dx, from],
        [bx + dx + dz, bz + dz - dx, to], [bx + dx - dz, bz + dz + dx, to],
      ]
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        positions.push(corners[corner][0], 0, corners[corner][1])
        orders.push(corners[corner][2])
      }
    }
  })
  return { positions: new Float32Array(positions), orders: new Float32Array(orders) }
}

type StripProps = {
  paths: Path[]
  width: number
  overlap: number
  y: number
  color: string
  draw: () => number
  opacity: () => number
}

function DrawnPaths({ paths, width, overlap, y, color, draw, opacity }: StripProps) {
  const mesh = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null!)
  const data = useMemo(() => strips(paths, width, overlap), [paths, width, overlap])
  const uniforms = useMemo(() => ({
    uDraw: { value: 0 }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color(color) },
  }), [color])
  useFrame(() => {
    const values = mesh.current.material.uniforms
    values.uDraw.value = draw()
    values.uOpacity.value = opacity()
    mesh.current.visible = values.uOpacity.value > .01 && values.uDraw.value > 0
  })
  return <mesh ref={mesh} position={[0, y, 0]} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
      <bufferAttribute attach="attributes-order" args={[data.orders, 1]} />
    </bufferGeometry>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide}
      vertexShader={`
        attribute float order;
        varying float vOrder;
        void main() {
          vOrder = order;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `}
      fragmentShader={`
        uniform float uDraw;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vOrder;
        void main() {
          if (vOrder > uDraw) discard;
          float tip = uDraw < 1.0 ? smoothstep(0.035, 0.0, uDraw - vOrder) : 0.0;
          gl_FragColor = vec4(mix(uColor, vec3(1.0), tip), uOpacity);
          #include <colorspace_fragment>
        }
      `} />
  </mesh>
}

// A microcontroller, sensor input, power stage, crystal and bus connector.
function schematic(): Path[] {
  const paths: Path[] = []
  const box = (x: number, z: number, w: number, h: number) => paths.push([
    [x - w / 2, z - h / 2], [x + w / 2, z - h / 2], [x + w / 2, z + h / 2],
    [x - w / 2, z + h / 2], [x - w / 2, z - h / 2],
  ])
  const ground = (x: number, z: number) => {
    for (let i = 0; i < 3; i++) paths.push([[x - .13 + i * .045, z + i * .055], [x + .13 - i * .045, z + i * .055]])
  }
  const resistor = (x: number, z: number, length: number) => {
    const path: Path = [[x, z]]
    for (let i = 0; i < 7; i++) path.push([x + length * (.2 + i * .1), z + (i === 0 || i === 6 ? 0 : i % 2 ? -.075 : .075)])
    path.push([x + length, z])
    paths.push(path)
  }
  box(0, 0, 1.25, 1.7)
  for (let i = 0; i < 6; i++) {
    const z = -.68 + i * .27
    paths.push([[-.625, z], [-.86, z]], [[.625, z], [.86, z]])
  }
  resistor(-1.62, -.68, .76)
  paths.push([[-1.62, -.68], [-1.95, -.68], [-1.95, -1.05]])
  box(-1.95, -1.17, .3, .2)
  // Operational amplifier on the analog input.
  paths.push([[-1.72, -.33], [-1.72, .33], [-1.18, 0], [-1.72, -.33]])
  paths.push([[-1.18, 0], [-.98, 0], [-.98, -.14], [-.86, -.14]])
  paths.push([[-2.1, -.16], [-1.72, -.16]], [[-1.72, .16], [-1.88, .16], [-1.88, .52]])
  ground(-1.88, .52)
  // Crystal and load capacitors.
  paths.push([[-.86, .4], [-1.12, .4], [-1.12, .83]], [[-.86, .67], [-.94, .67], [-.94, .96]])
  box(-1.12, .9, .26, .1)
  paths.push([[-1.25, 1.02], [-.99, 1.02]], [[-1.12, 1.02], [-1.12, 1.15]])
  ground(-1.12, 1.15)
  // Power switch, inductor and output capacitor.
  const coil: Path = [[.86, -.68], [1.02, -.68]]
  for (let i = 0; i <= 32; i++) coil.push([1.02 + i / 32 * .6, -.68 - Math.abs(sin(i / 32 * PI * 4)) * .13])
  coil.push([1.95, -.68], [1.95, -1.08])
  paths.push(coil, [[1.78, -.68], [1.78, -.44]], [[1.64, -.44], [1.92, -.44]], [[1.64, -.37], [1.92, -.37]],
    [[1.78, -.37], [1.78, -.18]])
  ground(1.78, -.18)
  paths.push([[1.82, -1.08], [2.08, -1.08]])
  box(1.78, .62, .36, .95)
  for (let i = 0; i < 3; i++) {
    const z = .13 + i * .27
    paths.push([[.86, z], [1.18 + i * .1, z], [1.18 + i * .1, .35 + i * .27], [1.6, .35 + i * .27]])
  }
  paths.push([[0, .85], [0, 1.08]])
  ground(0, 1.08)
  // Drawing sheet and title block.
  paths.push([[-2.3, -1.5], [2.3, -1.5], [2.3, 1.5], [-2.3, 1.5], [-2.3, -1.5]])
  paths.push([[1.25, 1.5], [1.25, 1.22], [2.3, 1.22]])
  return paths
}

function routing(): Path[] {
  const paths: Path[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = (i - 4) * .1
      const spread = (i - 4) * .21
      const bend = .74 + Math.abs(i - 4) * .06
      paths.push([[side * .56, z], [side * bend, z], [side * (bend + Math.abs(spread - z)), z + spread],
        [side * 1.98, z + spread]])
    }
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .1
      const spread = (i - 4) * .27
      const bend = .68 + Math.abs(i - 4) * .025
      paths.push([[x, side * .56], [x, side * bend], [x + spread, side * min(1.24, bend + Math.abs(spread) * .45)],
        [x + spread, side * 1.3]])
    }
  }
  return paths
}

function place(geometry: THREE.BufferGeometry, x: number, y: number, z: number) {
  return geometry.translate(x, y, z)
}
const block = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const round = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 2, min(w, h, d) * .16)
const tube = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 24)

type Component = { geometry: THREE.BufferGeometry; x: number; z: number }

function componentKit(): Component[] {
  const kit: Component[] = []
  const add = (x: number, z: number, parts: TintedPart[]) => kit.push({ geometry: bake(parts), x, z })
  const controller: TintedPart[] = [
    [place(round(.98, .17, .98), 0, .14, 0), '#16243a'],
    [place(block(.8, .01, .8), 0, .23, 0), '#3d4f6a'],
    [place(tube(.035, .02), -.3, .235, .3), '#e6f5ff'],
  ]
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      controller.push([place(block(.045, .06, .13), (i - 4) * .1, .07, side * .54), '#c0d4e6'])
      controller.push([place(block(.13, .06, .045), side * .54, .07, (i - 4) * .1), '#c0d4e6'])
    }
  }
  add(0, 0, controller)
  add(-1.33, -.8, [
    [place(round(1.42, .1, .92), 0, .1, 0), '#1c5fae'],
    [place(round(1.3, .09, .68), 0, .19, .03), '#0a121f'],
  ])
  const radio: TintedPart[] = [
    [place(block(.78, .06, 1), 0, .07, 0), '#101c2e'],
    [place(round(.66, .15, .66), 0, .17, .12), '#bccfde'],
  ]
  for (let i = 0; i < 4; i++) radio.push([place(block(.64 - i * .06, .015, .035), i * .03, .11, -.43 + i * .065), '#f0bd59'])
  add(1.45, -.82, radio)
  for (const x of [-1.25, 1.2]) {
    const terminal: TintedPart[] = []
    for (let i = 0; i < 4; i++) {
      terminal.push([place(round(.36, .42, .42), (i - 1.5) * .37, .25, 0), '#0e9a86'])
      terminal.push([place(tube(.11, .03), (i - 1.5) * .37, .47, 0), '#d6e6f2'])
      terminal.push([place(block(.17, .02, .035), (i - 1.5) * .37, .49, 0), '#1c2c40'])
      terminal.push([place(block(.2, .2, .02), (i - 1.5) * .37, .2, .21), '#0a2530'])
    }
    add(x, 1.15, terminal)
  }
  const inductor: TintedPart[] = [[place(tube(.2, .2), 0, .16, 0), '#1c2a3f']]
  for (let i = 0; i < 16; i++) {
    const angle = tau * i / 16
    inductor.push([new THREE.TorusGeometry(.105, .03, 6, 12).rotateY(-angle)
      .translate(cos(angle) * .27, .18, sin(angle) * .27), '#ee8a3d'])
  }
  add(-1.5, .28, inductor)
  for (const x of [.42, .8]) {
    add(x, -1.02, [
      [place(tube(.145, .48), 0, .28, 0), '#27394f'],
      [place(tube(.138, .02), 0, .53, 0), '#d2e2ee'],
    ])
  }
  add(1.98, .12, [
    [place(round(.5, .24, .52), 0, .17, 0), '#c3d5e2'],
    [place(block(.02, .1, .32), .25, .17, 0), '#0b1523'],
  ])
  add(1.25, .3, [
    [place(round(.36, .16, .3), 0, .12, 0), '#18263b'],
    [place(block(.36, .03, .14), 0, .06, -.2), '#c3d5e2'],
  ])
  add(-.82, .72, [[place(round(.34, .13, .16), 0, .1, 0), '#ccdce8']])
  return kit
}

const leds = [-.22, 0, .22]
const code = [
  'int main(void) {',
  '  board_init();',
  '  while (1) {',
  '    read_inputs(&state);',
  '    run_control(&state);',
  '    write_outputs(&state);',
  '    rs485_send(&state);',
  '  }',
  '}',
]

function CodePanel({ progress }: { progress: () => number }) {
  const panel = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null!)
  const shown = useRef(-1)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 560
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(() => {
    const p = progress()
    const opacity = ramp(p, 2.95, 3.15) * (1 - ramp(p, 4.02, 4.25))
    panel.current.visible = opacity > .01
    panel.current.material.opacity = opacity
    panel.current.position.y = 1.72 + (1 - ramp(p, 2.95, 3.3)) * .5
    const characters = floor(clamp((p - 3.05) / .75) * code.join('').length)
    if (!panel.current.visible || characters === shown.current) return
    shown.current = characters
    const map = panel.current.material.map
    const pen = (map?.image as HTMLCanvasElement | undefined)?.getContext('2d')
    if (!map || !pen) return
    pen.clearRect(0, 0, 1024, 560)
    pen.fillStyle = '#071523e8'
    pen.strokeStyle = '#4fe9ff88'
    pen.lineWidth = 3
    pen.beginPath()
    pen.roundRect(3, 3, 1018, 554, 28)
    pen.fill()
    pen.stroke()
    pen.font = '500 38px "IBM Plex Mono", monospace'
    let left = characters
    code.forEach((line, i) => {
      const text = line.slice(0, max(0, left))
      left -= line.length
      pen.fillStyle = '#587089'
      pen.fillText(String(i + 1), 34, 72 + i * 54)
      pen.fillStyle = /int|while/.test(line) ? '#c4a6ff' : '#d9f6ff'
      pen.fillText(text, 96, 72 + i * 54)
    })
    map.needsUpdate = true
  })
  return <mesh ref={panel} position={[0, 1.72, -.6]}>
    <planeGeometry args={[3.5, 1.91]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}

export default function BuildScene({ progress, reduced }: { progress: MotionValue<number>; reduced: boolean }) {
  const root = useRef<THREE.Group>(null!)
  const board = useRef<THREE.Mesh>(null!)
  const sheet = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null!)
  const parts = useRef<THREE.Group>(null!)
  const tray = useRef<THREE.Mesh>(null!)
  const lid = useRef<THREE.Group>(null!)
  const clock = useRef({ time: 1, power: 1 })
  // The scene eases toward the scroll position instead of jumping with each wheel step.
  const eased = useRef(reduced ? 5 : 0)
  const current = () => eased.current
  const drawing = useMemo(() => schematic(), [])
  const traces = useMemo(() => routing(), [])
  const kit = useMemo(() => componentKit(), [])
  const housing = useMemo(() => {
    const wall = '#22344c'
    return bake([
      [place(round(5, .1, 3.5), 0, -.36, 0), '#1a2a40'],
      [place(block(5, .62, .08), 0, -.08, -1.71), wall],
      [place(block(5, .3, .08), 0, -.24, 1.71), wall],
      [place(block(.08, .5, 3.4), -2.46, -.14, 0), wall],
      [place(block(.08, .3, 3.4), 2.46, -.24, 0), wall],
    ])
  }, [])
  const lidEdges = useMemo(() => {
    const shell = block(5, 1, 3.5)
    const edges = new THREE.EdgesGeometry(shell)
    shell.dispose()
    return edges
  }, [])
  useEffect(() => () => {
    kit.forEach(part => part.geometry.dispose())
    housing.dispose()
    lidEdges.dispose()
  }, [housing, kit, lidEdges])

  useFrame(({ viewport }, delta) => {
    const dt = min(.05, delta)
    clock.current.time += reduced ? 0 : dt
    const target = reduced ? 5 : min(5, progress.get() * 5.25)
    eased.current += (target - eased.current) * (reduced ? 1 : 1 - exp(-dt * 7))
    const p = eased.current
    const { time } = clock.current
    root.current.rotation.set(
      keyframe(p, [1.32, 1.02, .8, .68, .55, .62]),
      keyframe(p, [0, -.16, -.5, -.22, .1, .58]) + sin(time * .5) * .05,
      0,
    )
    root.current.position.y = keyframe(p, [0, 0, -.15, -.85, -.95, -.35]) + sin(time * 1.1) * .04
    root.current.scale.setScalar(min(1.02, viewport.width / keyframe(p, [5.4, 5.6, 5.8, 6, 6.6, 7])))

    sheet.current.material.opacity = .34 * (1 - ramp(p, 1, 1.45))
    const grown = ramp(p, .95, 1.4)
    board.current.visible = grown > 0
    board.current.scale.set(max(.001, grown), 1, max(.001, ramp(p, 1, 1.5)))
    parts.current.children.forEach((part, i) => {
      const fall = clamp((p - 2 - i / kit.length * .6) / .34)
      // A small settling bounce at the end of each placement.
      const height = (1 - fall) ** 2 * 3.6 + Math.abs(sin(fall * PI * 2.5)) * (1 - fall) * .35
      part.visible = fall > 0
      part.position.y = .05 + height
      part.rotation.y = (1 - fall) * (i % 2 ? 1.6 : -1.6)
      part.scale.setScalar(min(1, fall * 4))
    })
    const close = ramp(p, 4.05, 4.6)
    tray.current.visible = close > 0
    tray.current.position.y = -(1 - close) * 3.2
    const lidClose = ramp(p, 4.25, 4.85)
    lid.current.visible = lidClose > 0
    lid.current.position.y = .33 + (1 - lidClose) * 3.4
  })

  return <>
    <group ref={root}>
      <mesh ref={sheet} position={[0, .055, 0]} rotation={[-PI / 2, 0, 0]}>
        <planeGeometry args={[4.6, 3]} />
        <meshBasicMaterial color="#0b3a63" transparent depthWrite={false} />
      </mesh>
      <DrawnPaths paths={drawing} width={.024} overlap={.2} y={.085} color="#6ff0ff"
        draw={() => clamp((current() + .4) / 1.25)} opacity={() => 1 - ramp(current(), 1.05, 1.5)} />
      <mesh ref={board} position={[0, -.03, 0]}>
        <boxGeometry args={[4.6, .13, 3]} />
        <meshPhongMaterial color="#06474f" shininess={70} specular="#1d444c" />
      </mesh>
      <DrawnPaths paths={traces} width={.032} overlap={.45} y={.045} color="#f2b04c"
        draw={() => clamp((current() - 1.35) / .6)} opacity={() => 1} />
      <Solids clock={clock} count={traces.length + 4} place={(pad, i, _, color) => {
        const corner = i - traces.length
        const [x, z] = corner < 0 ? traces[i][traces[i].length - 1]
          : [corner % 2 ? 2.14 : -2.14, corner > 1 ? 1.34 : -1.34]
        pad.position.set(x, .045, z)
        pad.scale.setScalar(ramp(current(), 1.5 + (i % 9) * .03, 1.75 + (i % 9) * .03) * (corner < 0 ? 1 : 1.9))
        color.copy(gold)
      }}>
        <cylinderGeometry args={[.05, .05, .02, 14]} />
      </Solids>
      <group ref={parts}>
        {kit.map((part, i) => (
          <mesh key={i} geometry={part.geometry} position={[part.x, 0, part.z]}>
            <meshPhongMaterial vertexColors shininess={55} specular="#62758c" />
          </mesh>
        ))}
      </group>
      <Solids clock={clock} count={18} place={(chip, i, _, color) => {
        const fall = clamp((current() - 2.15 - i * .03) / .28)
        const [x, z] = traces[i * 2][2]
        chip.position.set(x * 1.06, .09 + (1 - fall) ** 2 * 3, z * 1.04)
        chip.scale.setScalar(fall ? 1 : 0)
        color.set(i % 3 ? '#1d2c42' : '#d3a36d')
      }}>
        <boxGeometry args={[.13, .07, .08]} />
      </Solids>
      {/* Solder flashes, firmware upload, trace traffic and status lights. */}
      <Glow clock={clock} count={kit.length} place={(point, i, _, color) => {
        const landed = current() - 2 - i / kit.length * .6 - .3
        point.set(kit[i].x, .2, kit[i].z)
        color.copy(gold)
        return landed > 0 && landed < .2 ? 1.7 * (1 - landed / .2) : 0
      }} />
      <Glow clock={clock} count={54} place={(point, i, time, color) => {
        const strength = ramp(current(), 3.1, 3.3) * (1 - ramp(current(), 4, 4.15))
        const u = fract(time * .65 + i * .618)
        const angle = i * 2.4 + u * 3
        const radius = (1 - u) * .75 + .12
        point.set(cos(angle) * radius, 2.25 - u * 2, sin(angle) * radius)
        color.copy(i % 3 ? cyan : green)
        return strength * .22
      }} />
      <Glow clock={clock} count={traces.length * 2} place={(point, i, time, color) => {
        const strength = ramp(current(), 3.45, 3.8)
        if (!strength) return 0
        const path = traces[i % traces.length]
        const u = fract(time * .45 + i * .377)
        const [x, z] = pointOn(path, i % 2 ? u : 1 - u)
        point.set(x, .08, z)
        color.copy(i % 4 ? cyan : gold)
        return strength * .2
      }} />
      <Solids clock={clock} count={3} place={(led, i, _, color) => {
        led.position.set(leds[i], .1, 1.2)
        led.scale.setScalar(ramp(current(), 2.55 + i * .06, 2.7 + i * .06))
        color.set(['#ff7082', '#ffd46b', '#61ffb2'][i])
      }}>
        <boxGeometry args={[.1, .1, .14]} />
      </Solids>
      <Glow clock={clock} count={3} place={(point, i, time, color) => {
        point.set(leds[i], .18, 1.2)
        color.set(['#ff5f76', '#ffcb52', '#4dffa4'][i])
        const lit = i === 2 || sin(time * (3 + i * 2)) > 0
        return lit ? ramp(current(), 3.6, 3.8) * .62 : 0
      }} />
      <Solids glow clock={clock} count={40} place={(dot, i, time, color) => {
        const t = i / 39
        dot.position.set(-1.33 + (t - .5) * 1.16, .31, -.77 + sin(t * 12 - time * 4) * sin(t * PI) * .22)
        dot.scale.setScalar(ramp(current(), 3.7 + t * .2, 3.8 + t * .2))
        color.copy(cyan)
      }}>
        <boxGeometry args={[.034, .012, .034]} />
      </Solids>
      <Solids glow clock={clock} count={4} place={(ring, i, time, color) => {
        const u = fract(time * .35 + i / 4)
        ring.position.set(1.45, .9 + u * .9, -1)
        ring.rotation.x = PI / 2
        ring.scale.set(.15 + u * .85, .15 + u * .85, 1)
        color.copy(cyan).multiplyScalar(sin(u * PI) * ramp(current(), 4.55, 4.85))
      }}>
        <torusGeometry args={[1, .014, 5, 44]} />
      </Solids>
      <mesh ref={tray} geometry={housing}>
        <meshPhongMaterial vertexColors shininess={45} specular="#536b88" />
      </mesh>
      <group ref={lid}>
        <mesh>
          <boxGeometry args={[5, 1, 3.5]} />
          <meshPhongMaterial color="#8adfff" transparent opacity={.1} depthWrite={false} shininess={120} />
        </mesh>
        <lineSegments geometry={lidEdges}>
          <lineBasicMaterial color="#7be8ff" transparent opacity={.75} />
        </lineSegments>
      </group>
    </group>
    <CodePanel progress={current} />
  </>
}
