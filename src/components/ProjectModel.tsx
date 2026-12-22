import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import ProjectSimulation from './ProjectSimulation'

const tau = Math.PI * 2
const steel = '#aec5da'
const dark = '#1b283f'
const gold = '#f8ba53'
const ceramic = '#43536b'
const copper = '#ef8034'
const solder = '#e0f2ff'

// Bake the static parts of each layer into one vertex-colored mesh, even on small screens.
function makeAssembly(index: number, accent: string) {
  const layers: THREE.BufferGeometry[][] = [[], [], [], []]
  let layer = 0
  function part(source: THREE.BufferGeometry, color: string, x: number, y: number, z: number,
    rx = 0, ry = 0, rz = 0) {
    const geometry = source.index ? source.toNonIndexed() : source
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const tint = new THREE.Color(color)
    const count = geometry.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    layers[layer].push(geometry)
  }
  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number,
    bevel = 0, angle = 0) {
    const shape = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new THREE.BoxGeometry(w, h, d)
    part(shape, color, x, y, z, 0, angle)
  }
  function cylinder(color: string, x: number, y: number, z: number, r: number, h: number, turn = 0) {
    part(new THREE.CylinderGeometry(r, r, h, 24), color, x, y, z, 0, 0, turn)
  }
  function ring(color: string, x: number, y: number, z: number, radius: number, tube: number) {
    part(new THREE.TorusGeometry(radius, tube, 8, 32), color, x, y, z, Math.PI / 2)
  }
  // Ground plate and four standoffs.
  box('#283951', 0, -.24, 0, 4.96, .16, 3.24, .065)
  box(accent, 0, -.15, 0, 4.85, .035, 3.15)
  box('#0a1528', 0, -.105, 0, 4.9, .065, 3.2, .03)
  for (const x of [-2.2, 2.2]) {
    for (const z of [-1.35, 1.35]) {
      cylinder(gold, x, -.03, z, .1, .21)
      cylinder(dark, x, -.4, z, .14, .18)
    }
  }
  layer = 1
  box(['#075057', '#142d65', '#17443d', '#532535'][index % 4], 0, .08, 0, 4.8, .12, 3.1, .052)
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      ring(gold, side * 2.2, .15, sign * 1.35, .106, .023)
      cylinder('#0b1323', side * 2.2, .15, sign * 1.35, .075, .02)
    }
    for (let i = 0; i < 16; i++) {
      const z = (i - 7.5) * .13
      const offset = Math.sign(z) * .22
      const elbow = 1.15 + (i % 4) * .09
      const color = i % 4 === 0 ? accent : '#50838c'
      box(color, side * elbow / 2, .147, z, elbow, .01, .018)
      box(color, side * (elbow + .11), .147, z + offset / 2, .314, .01, .018, 0, -side * Math.sign(z) * Math.PI / 4)
      box(color, side * (elbow / 2 + 1.13), .147, z + offset, 2.04 - elbow, .01, .018)
      cylinder(gold, side * 2.04, .15, z + offset, .04, .025)
    }
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * .208
      box(gold, x, .16, side * 1.43, .104, .02, .19)
      if (i % 3 !== 1) {
        box(solder, x, .19, side * 1.17, .14, .075, .2)
        box(i % 4 ? dark : '#c6935d', x, .225, side * 1.17, .146, .05, .108)
      }
    }
  }
  layer = 2
  // Universal logic package with gull-wing contacts and alignment mark.
  function chip(x: number, z: number, size: number) {
    box('#122036', x, .265, z, size, .19, size, .04)
    box(ceramic, x, .365, z, size * .82, .014, size * .82)
    cylinder(solder, x - size * .31, .38, z + size * .31, .03, .018)
    for (let side = -1; side <= 1; side += 2) {
      for (let n = 0; n < 9; n++) {
        const pos = (n - 4) * size / 10
        const edge = side * (size / 2 + .057)
        box(steel, x + pos, .203, z + edge, .042, .094, .143)
        box(steel, x + edge, .203, z + pos, .143, .094, .042)
      }
    }
  }
  const screen = index === 1 || index === 8
  const charger = index === 2 || index === 3
  const wireless = index === 4 || index === 6
  chip(screen || charger || index === 7 ? -1.45 : 0, 0, screen || charger || index === 7 ? .68 : 1.13)
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * .38
    box(dark, x, .226, -.92, .26, .13, .21)
    box(i % 2 ? accent : '#a2ffd7', x, .303, -.92, .16, .034, .085)
  }
  function terminal(x: number, count: number) {
    for (let n = 0; n < count; n++) {
      const z = (n - (count - 1) / 2) * .412
      box('#078d82', x, .43, z, .58, .56, .395, .025)
      cylinder(steel, x, .72, z, .13, .039)
      box(dark, x, .745, z, .193, .015, .044, 0, n * .6)
      box(dark, x + Math.sign(x) * .29, .41, z, .024, .26, .24)
      box(gold, x + Math.sign(x) * .31, .38, z, .014, .061, .19)
    }
  }
  function capacitor(x: number, z: number) {
    cylinder('#243445', x, .43, z, .17, .56)
    cylinder(steel, x, .721, z, .165, .032)
    box(ceramic, x, .743, z, .26, .012, .018)
    box(ceramic, x, .743, z, .018, .012, .26)
  }
  if (index === 0) {
    terminal(-2, 5)
    terminal(2, 5)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        box('#2564a9', sign * 1.19, .422, (i - 1) * .64, .55, .54, .57, .035)
        box(steel, sign * 1.19, .699, (i - 1) * .64, .29, .012, .043)
      }
    }
  } else if (screen) {
    for (const z of [-.76, 0, .76]) {
      cylinder(dark, 1.92, .45, z, .23, .56)
      cylinder(steel, 1.92, .74, z, .195, .05)
      box(dark, 1.92, .78, z - .088, .03, .022, .13)
    }
  } else if (charger) {
    terminal(2, 5)
    for (const z of [-.78, 0, .78]) capacitor(1.3, z)
  } else if (wireless) {
    for (const z of [-.7, 0, .7]) capacitor(-1.15, z)
    box(steel, 1.33, .345, 0, .95, .38, 1.5, .038)
    for (let i = 0; i < 7; i++) box(gold, 2.09, .19, (i - 3) * .23, .38, .028, .052)
  } else if (index === 5) {
    // The rotating wheels are drawn by ProjectSimulation; these are their axles.
    for (const z of [-1.02, 1.02]) cylinder(steel, 0, -.18, z, .07, 4.8, Math.PI / 2)
  } else {
    terminal(2, 3)
    for (const z of [-.86, .86]) capacitor(-1.71, z)
  }
  layer = 3
  if (screen) {
    box(steel, .14, .49, 0, 2.68, .24, 1.99, .07)
    box(dark, .14, .627, 0, 2.59, .055, 1.91)
    box('#04192c', .14, .662, 0, 2.37, .02, 1.7)
    for (let n = -4; n <= 4; n++) box('#1b5566', .14 + n * .25, .68, 0, .012, .01, 1.6)
    for (let n = -3; n <= 3; n++) box('#1b5566', .14, .68, n * .22, 2.3, .01, .012)
  } else if (index === 2) {
    cylinder(dark, 0, .4, 0, .43, .48)
    for (let turn = 0; turn < 22; turn++) {
      const angle = tau * turn / 22
      part(new THREE.TorusGeometry(.204, .052, 6, 14), copper,
        Math.cos(angle) * .6, .51, Math.sin(angle) * .6, 0, -angle)
    }
  } else if (index === 3) {
    // Motor housing. The coils and rotor are drawn by ProjectSimulation.
    cylinder(dark, 0, .41, 0, .96, .1)
    ring(steel, 0, .5, 0, .93, .055)
    ring(steel, 0, .82, 0, .93, .04)
    for (let i = 0; i < 6; i++) {
      const angle = tau * (i + .5) / 6
      cylinder(gold, Math.cos(angle) * .93, .65, Math.sin(angle) * .93, .04, .34)
    }
  } else if (wireless) {
    cylinder(gold, -1.98, .41, -.76, .155, .48)
    cylinder('#5d7395', -1.98, 1.05, -.76, .09, 1.13)
    cylinder(accent, -1.98, 1.61, -.76, .116, .055)
    if (index === 4) {
      for (const z of [.25, .85]) cylinder(z > .5 ? '#f65a60' : solder, -1.94, .39, z, .205, .46)
    }
  } else if (index === 5) {
    box('#12627f', 0, .64, 1.15, 1.93, .93, .09)
    for (const x of [-.5, .5]) {
      part(new THREE.CylinderGeometry(.387, .387, .46, 24), steel, x, .68, 1.42, Math.PI / 2)
      part(new THREE.CylinderGeometry(.294, .294, .04, 24), dark, x, .68, 1.662, Math.PI / 2)
    }
  } else if (index === 7) {
    for (const z of [-.44, .44]) {
      cylinder('#209c97', .32, .6, z, .38, 2.29, Math.PI / 2)
      cylinder(solder, 1.49, .6, z, .33, .075, Math.PI / 2)
    }
  } else {
    box('#192f44', 0, .51, .01, 1.09, .23, 1.09, .036)
    for (let n = -4; n <= 4; n++) box(steel, n * .114, .754, .01, .059, .275, 1.035, .015)
  }
  return layers.map(parts => mergeGeometries(parts))
}

type ModelProps = {
  index: number
  accent: string
  expanded: boolean
  wire: boolean
  running: boolean
  reduced: boolean
  yaw: number
  pitch: number
}

// Adds the build-up edge and a recurring diagnostic sweep to the standard material.
function addScan(this: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, this.userData.scan)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vScan;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvScan = position.x;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying float vScan;
      uniform float uEdge;
      uniform float uSweep;
      uniform vec3 uTint;`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vScan > uEdge) discard;`)
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float buildLine = smoothstep(0.22, 0.0, uEdge - vScan);
      float sweepLine = smoothstep(0.3, 0.0, abs(vScan - uSweep));
      gl_FragColor.rgb += uTint * (buildLine * 1.6 + sweepLine * 0.32);`)
}

function Assembly({ index, accent, expanded, wire, running, reduced, yaw, pitch }: ModelProps) {
  const root = useRef<THREE.Group>(null!)
  const group = useRef<THREE.Group>(null!)
  const skins = useRef<THREE.Material[]>([])
  // Reduced motion and paused models hold a representative moment of the simulation.
  const clock = useRef({ time: 1.7, power: reduced ? 1 : 0 })
  const reveal = useRef(reduced ? 1 : 0)
  const scan = useMemo(() => ({
    uEdge: { value: reduced ? 9 : -9 }, uSweep: { value: -9 }, uTint: { value: new THREE.Color(accent) },
  }), [accent, reduced])
  const layers = useMemo(() => makeAssembly(index, accent), [index, accent])
  const wave = useMemo(() => new THREE.BufferGeometry().setAttribute('position',
    new THREE.BufferAttribute(new Float32Array(160 * 3), 3)), [])
  useEffect(() => () => {
    layers.forEach(geometry => geometry.dispose())
  }, [layers])
  useEffect(() => () => wave.dispose(), [wave])
  useFrame(({ viewport, invalidate }, delta) => {
    const dt = Math.min(.05, delta)
    if (running) clock.current.time += dt
    const { time } = clock.current
    const follow = reduced ? 1 : 1 - Math.exp(-dt * 9)
    let settling = reveal.current < 1
    // A scan line builds the board from left to right, then its simulation powers up.
    reveal.current = reduced ? 1 : Math.min(1, reveal.current + dt / 1.5)
    const build = Math.min(1, reveal.current / .72)
    const power = Math.max(0, (reveal.current - .6) / .4)
    clock.current.power = power * power * (3 - 2 * power)
    const uniforms = skins.current[0]?.userData.scan as typeof scan | undefined
    if (uniforms) {
      uniforms.uEdge.value = build === 1 ? 9 : -3 + build * 6
      uniforms.uSweep.value = running ? -4 + (time * 1.9) % 15 : -9
    }
    function approach(value: number, target: number) {
      if (Math.abs(value - target) < .001) return target
      settling = true
      return value + (target - value) * follow
    }
    const model = root.current
    model.rotation.order = 'XYZ'
    model.rotation.x = approach(model.rotation.x, pitch)
    model.rotation.y = approach(model.rotation.y, yaw + .16 * Math.sin(time * .62))
    // Effects above the antenna or solar panel, and the car's obstacle, need extra room.
    const tall = index === 2 || index === 4 || index === 6
    const room = tall ? .55 : index === 5 ? .45 : 0
    const size = Math.min(viewport.width / 6.45, viewport.height / ((expanded ? 6.8 : 5.35) + room))
    model.scale.setScalar(approach(model.scale.x, size))
    const lift = (tall ? -.22 : index === 5 ? .2 : 0) * model.scale.y
    model.position.y = lift + Math.sin(time * 1.34) * .06
    group.current.children.forEach((layer, i) => {
      layer.position.y = approach(layer.position.y, -.25 + (expanded ? (i - 1.5) * .89 : 0))
    })
    if (index === 1) {
      const points = wave.getAttribute('position')
      for (let i = 0; i < points.count; i++) {
        const t = i / (points.count - 1)
        const amplitude = Math.sin(t * tau * 2.5 - time * 3)
        points.setXYZ(i, .14 + (t - .5) * 2.25, .7, amplitude * .51)
      }
      points.needsUpdate = true
    }
    if (settling) invalidate()
  })
  return <group ref={root} rotation={[reduced ? pitch : .36, reduced ? yaw : -1.4, 0]}>
    <group ref={group}>
      {layers.map((geometry, i) => (
        <group key={i} position={[0, reduced ? -.25 : (i - 1.5) * 1.16, 0]}>
          <mesh geometry={geometry}>
            <meshPhongMaterial ref={material => {
              if (material) skins.current[i] = material
            }} vertexColors shininess={42} specular="#526278" wireframe={wire}
              userData={{ scan }} onBeforeCompile={addScan} />
          </mesh>
          <ProjectSimulation index={index} layer={i} accent={accent} wire={wire} clock={clock} />
          {i === 3 && index === 1 && (
            <points geometry={wave} frustumCulled={false}>
              <pointsMaterial size={.046} color={accent} toneMapped={false} />
            </points>
          )}
        </group>
      ))}
    </group>
  </group>
}

const resolutions = [.8, 1, 1.25, 1.6]

function initialQuality() {
  const { hardwareConcurrency, deviceMemory } = navigator as Navigator & { deviceMemory?: number }
  // Hardware hints only affect startup. Measured frame times decide subsequent changes.
  const limited = (hardwareConcurrency > 0 && hardwareConcurrency <= 4) || (deviceMemory ?? Infinity) <= 4
  const native = window.devicePixelRatio || 1
  const ceiling = resolutions.findIndex(dpr => dpr >= native)
  return limited ? 1 : ceiling < 0 ? resolutions.length - 1 : ceiling
}

function FrameMonitor({ quality, onChange }: { quality: number; onChange: (level: number) => void }) {
  const sample = useRef({ elapsed: 0, frames: 0, slow: 0, fast: 0, warmup: .4 })

  useFrame((_, delta) => {
    const stats = sample.current
    // Don't count startup, tab suspension or isolated long stalls as sustained GPU load.
    if (document.hidden || delta > .5) {
      sample.current = { elapsed: 0, frames: 0, slow: 0, fast: 0, warmup: .4 }
      return
    }
    if (stats.warmup > 0) {
      stats.warmup -= delta
      return
    }
    stats.frames++
    stats.elapsed += delta
    if (stats.elapsed < .75) return

    const fps = stats.frames / stats.elapsed
    stats.frames = 0
    stats.elapsed = 0
    stats.slow = fps < 42 ? stats.slow + 1 : 0
    stats.fast = fps > 55 ? stats.fast + 1 : 0

    // Move down quickly, but require sustained headroom before restoring sharpness.
    if (stats.slow >= 2 && quality > 0) {
      onChange(quality - 1)
    } else if (stats.fast >= 5 && quality < resolutions.length - 1 &&
      resolutions[quality] < window.devicePixelRatio) {
      onChange(quality + 1)
    }
  })
  return null
}

export default function ProjectModel(props: ModelProps) {
  const [quality, setQuality] = useState(initialQuality)
  return (
    <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 72, near: .1, far: 40 }}
      dpr={Math.min(window.devicePixelRatio || 1, resolutions[quality])}
      frameloop={props.running ? 'always' : 'demand'} gl={{ alpha: true, antialias: true }}>
      {props.running && <FrameMonitor key={`monitor-${quality}`} quality={quality} onChange={setQuality} />}
      <hemisphereLight args={['#dcf9ff', '#69789e', 1.62]} />
      <directionalLight position={[4, 7, 3]} intensity={2.5} />
      <directionalLight position={[-3, 1, -5]} color={props.accent} intensity={3.3} />
      <Assembly key={`model-${props.index}`} {...props} />
    </Canvas>
  )
}
