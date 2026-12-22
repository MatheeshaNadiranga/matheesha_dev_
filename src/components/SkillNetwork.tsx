import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { DISCIPLINES, SKILLS, connectedSkills, projectsUsing } from '@/data/skills'
import Scene from './Scene'
import SkillScene, { type SkillView } from './SkillScene'

const tau = Math.PI * 2
const tint = (color: string) => ({ '--tint': color }) as CSSProperties
const canRender = Boolean(window.WebGL2RenderingContext)

export default function SkillNetwork() {
  const reduced = Boolean(useReducedMotion())
  const [group, setGroup] = useState<number | null>(null)
  const [selected, setSelected] = useState(() => SKILLS.findIndex(({ name }) => name === 'STM32'))
  const view = useRef<SkillView>({
    yaw: 0, pitch: .26, target: null, dragging: false,
    picks: new Float32Array(SKILLS.length * 3), redraw: () => {},
  })
  const press = useRef({ x: 0, y: 0, moved: false })
  const skill = SKILLS[selected]
  const projects = projectsUsing(skill)

  // Turn the chosen discipline to the front by the shortest way round.
  function face(discipline: number) {
    const angle = -discipline * tau / 3
    view.current.target = angle + Math.round((view.current.yaw - angle) / tau) * tau
    view.current.redraw()
  }
  function filter(next: number | null) {
    setGroup(next)
    if (next === null) {
      view.current.target = null
      return
    }
    if (SKILLS[selected].group !== next) setSelected(SKILLS.findIndex(item => item.group === next))
    face(next)
  }
  function select(index: number) {
    setSelected(index)
    if (group !== null) setGroup(SKILLS[index].group)
    face(SKILLS[index].group)
  }
  function rotate(dx: number, dy: number) {
    view.current.target = null
    view.current.yaw += dx
    view.current.pitch = Math.max(-.7, Math.min(.9, view.current.pitch + dy))
    view.current.redraw()
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    view.current.dragging = false
    if (press.current.moved || event.type !== 'pointerup') return
    const box = event.currentTarget.getBoundingClientRect()
    const { picks } = view.current
    let nearest = -1
    let best = 34
    SKILLS.forEach((_, i) => {
      const distance = Math.hypot(picks[i * 3] - event.clientX + box.left,
        picks[i * 3 + 1] - event.clientY + box.top) + (1 - picks[i * 3 + 2]) * 20
      if (distance < best) {
        best = distance
        nearest = i
      }
    })
    if (nearest >= 0) select(nearest)
  }

  return (
    <section id="skills" className="skill-network" aria-labelledby="skills-title">
      <div className="skill-head">
        <h2 id="skills-title">One connected <span>skill set</span></h2>
        <p>Electronics, firmware and software meet in every device. Pick a skill to see what it connects to.</p>
        <div className="skill-filter" role="group" aria-label="Filter skills by discipline">
          <button aria-pressed={group === null} onClick={() => filter(null)}>All</button>
          {DISCIPLINES.map(({ name, color }, i) => (
            <button key={name} aria-pressed={group === i} style={tint(color)} onClick={() => filter(i)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      {canRender && (
        <Scene className="skill-scene" distance={11.5} role="img" tabIndex={0} data-rotate="true"
          aria-label="3D map of connected skills. Drag or use the arrow keys to rotate."
          onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return
            event.currentTarget.setPointerCapture(event.pointerId)
            press.current = { x: event.clientX, y: event.clientY, moved: false }
            view.current.dragging = true
          }}
          onPointerMove={event => {
            if (!view.current.dragging) return
            const dx = event.clientX - press.current.x
            const dy = event.clientY - press.current.y
            if (!press.current.moved && Math.hypot(dx, dy) < 6) return
            press.current = { x: event.clientX, y: event.clientY, moved: true }
            rotate(dx * .008, dy * .005)
          }}
          onPointerUp={release} onPointerCancel={release}
          onKeyDown={event => {
            if (!event.key.startsWith('Arrow')) return
            event.preventDefault()
            rotate(event.key === 'ArrowRight' ? .2 : event.key === 'ArrowLeft' ? -.2 : 0,
              event.key === 'ArrowDown' ? .12 : event.key === 'ArrowUp' ? -.12 : 0)
          }}>
          <SkillScene viewRef={view} group={group} selected={selected} reduced={reduced} />
        </Scene>
      )}
      <div className="skill-side">
        <div className="skill-chips">
          {SKILLS.map((item, i) => (group === null || item.group === group) && (
            <button key={item.name} aria-pressed={i === selected} onClick={() => select(i)}
              style={tint(DISCIPLINES[item.group].color)}>{item.name}</button>
          ))}
        </div>
        <div className="skill-detail" aria-live="polite" style={tint(DISCIPLINES[skill.group].color)}>
          <motion.div key={skill.name} initial={reduced ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }} transition={{ duration: .3 }}>
            <h3>{skill.name}</h3>
            <p><b>Connects to</b> {connectedSkills(selected).map(i => SKILLS[i].name).join(', ')}</p>
            {projects.length > 0 && (
              <p><b>Used in</b> {projects.slice(0, 3).map(({ title }) => title).join(', ')}
                {projects.length > 3 && ` and ${projects.length - 3} more`}</p>
            )}
          </motion.div>
        </div>
      </div>
      <style>{`
        .skill-network {
          display: grid; grid-template: auto 1fr / minmax(0, 1.45fr) minmax(320px, 1fr); column-gap: 3%;
          width: min(94%, 1460px); margin: auto; padding: clamp(60px, 11svh, 120px) 0;
        }
        .skill-head { grid-column: 2; align-self: end; }
        .skill-head h2 { text-wrap: balance; font: 700 clamp(32px, 3.5vw, 56px)/1.03 var(--title); letter-spacing: -.05em; }
        .skill-head h2 span { color: var(--aqua); }
        .skill-head p { margin: 16px 0 22px; max-width: 44ch; color: #b3c3d5; font-size: 15px; line-height: 1.65; }
        .skill-filter, .skill-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .skill-network button { --tint: var(--aqua); min-height: 40px; padding: 0 14px; border: 1px solid #86aecb40; border-radius: 10px; color: #c6d5e6; font-size: 13px; font-weight: 600; transition: color .2s, border-color .2s, background .2s; }
        .skill-network button:hover { border-color: var(--tint); color: #fff; }
        .skill-filter button[aria-pressed=true] { background: var(--tint); border-color: var(--tint); color: #03101a; }
        .skill-scene { grid-area: 1 / 1 / 3 / 2; min-height: min(78svh, 760px); min-width: 0; touch-action: pan-y; cursor: grab; }
        .skill-scene:active { cursor: grabbing; }
        .skill-side { grid-column: 2; padding-top: 22px; margin-top: 22px; border-top: 1px solid #86aecb30; }
        .skill-chips button { min-height: 34px; padding: 0 11px; font: 500 12px var(--mono); }
        .skill-chips button[aria-pressed=true] { color: var(--tint); border-color: var(--tint); background: color-mix(in srgb, var(--tint) 12%, transparent); }
        .skill-detail { min-height: 150px; margin-top: 24px; padding-left: 18px; border-left: 2px solid var(--tint); }
        .skill-detail h3 { font: 700 24px var(--title); letter-spacing: -.03em; color: var(--tint); }
        .skill-detail p { margin-top: 9px; color: #b3c3d5; font-size: 14px; line-height: 1.6; }
        .skill-detail b { margin-right: 5px; color: #fff; font-weight: 650; }
        @media (max-width: 960px) {
          .skill-network { grid-template: auto / 100%; width: 88%; }
          .skill-head, .skill-side, .skill-scene { grid-area: auto; }
          .skill-scene { min-height: 0; height: min(112vw, 560px); margin-inline: -4%; }
          .skill-side { margin-top: 8px; }
          .skill-filter button { padding: 0 11px; }
          .skill-chips button { min-height: 38px; }
        }
      `}</style>
    </section>
  )
}
