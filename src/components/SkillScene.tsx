import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DISCIPLINES, SKILL_LINKS, SKILLS } from '@/data/skills'
import { ramp } from '@/lib/scene'
import { Glow, Solids } from './ScenePrimitives'

export type SkillView = {
  yaw: number
  pitch: number
  target: number | null
  dragging: boolean
  // Screen position and depth of every skill, so taps can find the nearest one.
  picks: Float32Array
  redraw: () => void
}

type SkillSceneProps = {
  viewRef: RefObject<SkillView>
  group: number | null
  selected: number
  reduced: boolean
}

const { PI, sin, cos, sqrt, min, exp, floor } = Math
const tau = PI * 2
const fract = (n: number) => n - floor(n)
const tints = DISCIPLINES.map(({ color }) => new THREE.Color(color))
const hubs = DISCIPLINES.map((_, g) => new THREE.Vector3(
  sin(g * tau / 3) * 2.2, [.3, -.4, .15][g], cos(g * tau / 3) * 2.2))
const perGroup = SKILLS.length / DISCIPLINES.length
const spots = SKILLS.map(({ group }, i) => {
  const y = 1 - (i % perGroup + .5) / perGroup * 2
  const radius = sqrt(1 - y * y)
  const angle = i * 2.39996
  return new THREE.Vector3(cos(angle) * radius, y, sin(angle) * radius).multiplyScalar(1.42).add(hubs[group])
})
// Every skill joins its hub, the hubs join each other, then related skills join directly.
const lines = [
  ...SKILLS.map((skill, i) => ({ from: hubs[skill.group], to: spots[i], ends: [i], groups: [skill.group] })),
  ...hubs.map((hub, g) => ({ from: hub, to: hubs[(g + 1) % 3], ends: [] as number[], groups: [g, (g + 1) % 3] })),
  ...SKILL_LINKS.map(([a, b]) => ({
    from: spots[a], to: spots[b], ends: [a, b], groups: [SKILLS[a].group, SKILLS[b].group],
  })),
]
const linePositions = new Float32Array(lines.flatMap(({ from, to }) => [...from.toArray(), ...to.toArray()]))
const labels = [...SKILLS.map(({ name }) => name), ...DISCIPLINES.map(({ name }) => name)]

function labelTexture(text: string, color: string) {
  const canvas = document.createElement('canvas')
  const font = '650 44px "Manrope Variable", sans-serif'
  const measure = canvas.getContext('2d')!
  measure.font = font
  canvas.width = Math.ceil(measure.measureText(text).width) + 28
  canvas.height = 64
  const pen = canvas.getContext('2d')!
  pen.font = font
  pen.textBaseline = 'middle'
  pen.shadowColor = '#000'
  pen.shadowBlur = 10
  pen.fillStyle = color
  pen.fillText(text, 14, 34)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return { texture, aspect: canvas.width / canvas.height }
}

export default function SkillScene({ viewRef, group, selected, reduced }: SkillSceneProps) {
  const root = useRef<THREE.Group>(null!)
  const names = useRef<THREE.Group>(null!)
  const clock = useRef({ time: 1, power: 1 })
  const layout = useRef(labels.map((_, i) => ({ i, rank: 0, x: 0, y: 0, w: 0, h: 0, strength: 0, hidden: false })))
  const invalidate = useThree(state => state.invalidate)
  const textures = useMemo(() => labels.map((text, i) =>
    labelTexture(text, i < SKILLS.length ? '#eef8ff' : DISCIPLINES[i - SKILLS.length].color)), [])
  const point = useMemo(() => new THREE.Vector3(), [])
  const shown = (g: number) => group === null || g === group

  const lineColors = useMemo(() => new Float32Array(lines.flatMap(({ ends, groups }) => {
    const inGroup = group === null || groups.includes(group)
    const level = ends.includes(selected) ? 1.1 : inGroup ? .34 : .07
    return [groups[0], groups.at(-1)!].flatMap(g => tints[g].clone().multiplyScalar(level).toArray())
  })), [group, selected])

  useEffect(() => () => textures.forEach(({ texture }) => texture.dispose()), [textures])
  useEffect(() => {
    viewRef.current.redraw = invalidate
    invalidate()
  }, [group, invalidate, selected, viewRef])

  useFrame(({ camera, size, viewport }, delta) => {
    const dt = min(.05, delta)
    const { current } = viewRef
    if (!reduced) clock.current.time += dt
    if (current.target !== null) {
      current.yaw += (current.target - current.yaw) * (reduced ? 1 : 1 - exp(-dt * 4.5))
    } else if (!current.dragging && !reduced) {
      current.yaw += dt * .13
    }
    const sway = current.target === null || reduced ? 0 : sin(clock.current.time * .5) * .12
    root.current.rotation.set(current.pitch, current.yaw + sway, 0)
    const scale = group === null ? min(1.15, viewport.width / 8.2) : min(1.35, viewport.width / 7)
    const change = (scale - root.current.scale.x) * (reduced ? 1 : 1 - exp(-dt * 4.5))
    root.current.scale.setScalar(root.current.scale.x + change)
    root.current.updateMatrixWorld()

    names.current.children.forEach((child, i) => {
      const label = child as THREE.Sprite
      const isSkill = i < SKILLS.length
      const g = isSkill ? SKILLS[i].group : i - SKILLS.length
      point.copy(isSkill ? spots[i] : hubs[g]).applyMatrix4(root.current.matrixWorld)
      const depth = ramp(point.z / root.current.scale.x, -.7, 2.5)
      const strength = i === selected ? 1 : shown(g) ? depth : depth * .12
      // Labels keep a readable size even when the network is scaled down on phones.
      const height = (isSkill ? .235 : .31) * (i === selected ? 1.25 : 1) * Math.max(1, .82 / root.current.scale.x)
      label.scale.set(height * textures[i].aspect, height, 1)
      // Nearer labels are drawn larger, so their measured size has to grow with them.
      const nearness = camera.position.z / (camera.position.z - point.z)
      const pixels = size.height / viewport.height * root.current.scale.x * nearness
      point.project(camera)
      const slot = layout.current.find(item => item.i === i)!
      slot.strength = strength
      slot.rank = i === selected ? 9 : (shown(g) ? 2 : 0) + (isSkill ? depth : depth + .6)
      slot.w = label.scale.x * pixels
      slot.h = height * pixels
      slot.x = (point.x + 1) / 2 * size.width - slot.w / 2
      slot.y = (1 - point.y) / 2 * size.height - slot.h * (isSkill ? 1.35 : 2.35)
      if (!isSkill) return
      current.picks[i * 3] = (point.x + 1) / 2 * size.width
      current.picks[i * 3 + 1] = (1 - point.y) / 2 * size.height
      current.picks[i * 3 + 2] = depth
    })
    // Where names would overlap, only the nearest one stays.
    const order = layout.current.sort((a, b) => b.rank - a.rank)
    order.forEach((slot, n) => {
      const cut = slot.x < 0 || slot.x + slot.w > size.width || slot.y < 0
      slot.hidden = cut || order.slice(0, n).some(other => !other.hidden && other.strength > .15
        && slot.x < other.x + other.w && other.x < slot.x + slot.w
        && slot.y < other.y + other.h && other.y < slot.y + slot.h)
      const label = names.current.children[slot.i] as THREE.Sprite
      const goal = slot.hidden ? 0 : slot.strength
      label.material.opacity += (goal - label.material.opacity) * (reduced ? 1 : 1 - exp(-dt * 9))
      label.visible = label.material.opacity > .02
    })
  })

  return <group ref={root}>
    <lineSegments>
      <bufferGeometry key={`${group}-${selected}`}>
        <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        <bufferAttribute attach="attributes-color" args={[lineColors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
    <Solids clock={clock} count={SKILLS.length} place={(node, i, time, color) => {
      const active = i === selected
      node.position.copy(spots[i])
      node.scale.setScalar((active ? 1.75 + sin(time * 4) * .15 : 1) * (shown(SKILLS[i].group) ? 1 : .6))
      color.copy(tints[SKILLS[i].group]).multiplyScalar(active ? 1.5 : shown(SKILLS[i].group) ? .95 : .25)
    }}>
      <sphereGeometry args={[.085, 20, 14]} />
    </Solids>
    <Solids clock={clock} count={3} place={(hub, i, time, color) => {
      hub.position.copy(hubs[i])
      hub.rotation.set(time * .4, time * .55 + i, 0)
      color.copy(tints[i]).multiplyScalar(shown(i) ? .75 : .2)
    }}>
      <octahedronGeometry args={[.2, 0]} />
    </Solids>
    <Solids wire clock={clock} count={3} place={(cage, i, time, color) => {
      cage.position.copy(hubs[i])
      cage.rotation.set(-time * .25, time * .3, i)
      color.copy(tints[i]).multiplyScalar(shown(i) ? .9 : .2)
    }}>
      <icosahedronGeometry args={[.4, 1]} />
    </Solids>
    <Solids glow clock={clock} count={6} place={(ring, i, time, color) => {
      const g = i % 3
      ring.position.copy(hubs[g])
      ring.rotation.set(PI / 2 + (i > 2 ? .55 : -.4), (i > 2 ? 1 : -1) * time * .3 + g, 0)
      ring.scale.setScalar(i > 2 ? 1 : .82)
      color.copy(tints[g]).multiplyScalar(shown(g) ? .3 : .06)
    }}>
      <torusGeometry args={[.68, .007, 5, 72]} />
    </Solids>
    {/* Data moving between connected skills. */}
    <Glow clock={clock} count={lines.length} place={(pulse, i, time, color) => {
      const { from, to, ends, groups } = lines[i]
      const u = fract(time * .22 + i * .618)
      const active = ends.includes(selected)
      pulse.lerpVectors(from, to, u)
      color.copy(tints[u < .5 ? groups[0] : groups[groups.length - 1]])
      return sin(u * PI) * (active ? .38 : groups.some(shown) ? .2 : .05)
    }} />
    <Glow clock={clock} count={4} place={(halo, i, time, color) => {
      const g = i < 3 ? i : SKILLS[selected].group
      halo.copy(i < 3 ? hubs[i] : spots[selected])
      color.copy(tints[g]).multiplyScalar(i === 3 || shown(g) ? .8 : .15)
      return i < 3 ? 1.15 : .85 + sin(time * 4) * .12
    }} />
    <group ref={names}>
      {textures.map(({ texture }, i) => (
        <sprite key={labels[i]} position={i < SKILLS.length ? spots[i] : hubs[i - SKILLS.length]}
          center={new THREE.Vector2(.5, i < SKILLS.length ? -.35 : -1.35)} renderOrder={2}>
          <spriteMaterial map={texture} transparent depthWrite={false} depthTest={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  </group>
}
