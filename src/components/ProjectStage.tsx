import { lazy, Suspense, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import {
  Activity, ArrowLeft, ArrowRight, Box, Boxes, Layers3, RotateCcw, Pause, Play, ExternalLink,
} from 'lucide-react'
import { PROJECTS } from '@/data/projects'

const ProjectModel = lazy(() => import('./ProjectModel'))
const palette = ['#4effdf', '#61e9ff', '#ffb86e', '#fa967e', '#b29aff', '#ffd168', '#54dbff', '#85edad', '#adadff']
const simulations = [
  'Relays switching machine outputs in sequence',
  'A live signal with its history stacked in 3D',
  'A tracking solar panel charging through the inductor',
  'Six-step commutation turning the motor',
  'Radio waves becoming sound',
  'Driving while ultrasonic echoes find an obstacle',
  'Sensor nodes exchanging packets with a hub',
  'Sleep, wake and battery charge cycles',
  'Raised pixels drawing on the display',
]
const homeAngle = { yaw: -.58, pitch: .79 }
const pad = (n: number) => String(n).padStart(2, '0')

export default function ProjectStage() {
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [wire, setWire] = useState(false)
  const [angle, setAngle] = useState(homeAngle)
  const [motionEnabled, setMotionEnabled] = useState<boolean | null>(null)
  const reduced = Boolean(useReducedMotion())
  const playing = motionEnabled ?? !reduced
  const stage = useRef<HTMLDivElement>(null)
  const near = useInView(stage, { margin: '250px 0px' })
  const visible = useInView(stage)
  const last = useRef({ x: 0, y: 0 })
  const project = PROJECTS[index]
  const accent = palette[index] ?? '#47dcff'
  function select(next: number) {
    setAngle(homeAngle)
    setIndex((next + PROJECTS.length) % PROJECTS.length)
  }
  function rotate(dx: number, dy: number) {
    setAngle(old => ({
      yaw: old.yaw + dx,
      pitch: Math.max(-1.45, Math.min(1.55, old.pitch + dy)),
    }))
  }
  return (
    <div ref={stage} className="project-stage" role="region" aria-label="Interactive hardware concepts">
      <div className="model-area">
        <div className="model-caption"><Box size={16} />3D concept <span>Drag to rotate</span></div>
        <div className="model-viewport" role="img" tabIndex={0} data-rotate="true"
          aria-label={`${project.title} concept. Drag or use the arrow keys to rotate.`}
          onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return
            event.currentTarget.setPointerCapture(event.pointerId)
            last.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerMove={event => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
            rotate((event.clientX - last.current.x) * .012, (event.clientY - last.current.y) * .009)
            last.current = { x: event.clientX, y: event.clientY }
          }}
          onKeyDown={event => {
            if (!event.key.startsWith('Arrow')) return
            event.preventDefault()
            rotate(event.key === 'ArrowRight' ? .16 : event.key === 'ArrowLeft' ? -.16 : 0,
              event.key === 'ArrowDown' ? .12 : event.key === 'ArrowUp' ? -.12 : 0)
          }}>
          {near && <Suspense fallback={<span className="font-mono text-sm text-cyan-300">Loading model…</span>}>
            <ProjectModel index={index} accent={accent} expanded={expanded} wire={wire}
              {...angle} running={playing && visible} reduced={reduced} />
          </Suspense>}
        </div>
        <p className="model-simulation" style={{ color: accent }}>
          <Activity size={15} /><span><b>Simulation</b> {simulations[index]}</span>
        </p>
        <div className="model-controls">
          <button aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
            <Layers3 />{expanded ? 'Assemble' : 'Explode'}
          </button>
          <button aria-pressed={wire} onClick={() => setWire(!wire)}><Boxes />Wireframe</button>
          <button aria-label="Reset model rotation" onClick={() => setAngle(homeAngle)}><RotateCcw /></button>
          <button aria-label={playing ? 'Pause model' : 'Play model'} onClick={() => setMotionEnabled(!playing)}>
            {playing ? <Pause /> : <Play />}
          </button>
        </div>
      </div>
      <div className="model-copy">
        <div className="flex items-center gap-2">
          <span className="mr-auto font-mono text-sm" style={{ color: accent }}>
            {pad(index + 1)} <span className="text-slate-400">/ {pad(PROJECTS.length)}</span>
          </span>
          <button aria-label="Previous model" onClick={() => select(index - 1)}><ArrowLeft /></button>
          <button aria-label="Next model" onClick={() => select(index + 1)}><ArrowRight /></button>
        </div>
        <div aria-live="polite">
          <motion.div key={project.title} initial={reduced ? false : { opacity: 0, rotateX: -18, y: 14 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: .42 }}>
            <h2>{project.title}</h2>
            <p>{project.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {project.tech.slice(0, 4).map(tech => <span className="model-tech" key={tech}>{tech}</span>)}
            </div>
            <a href={project.link} target="_blank" rel="noreferrer" style={{ color: accent }}>
              Project reference <ExternalLink size={15} />
            </a>
          </motion.div>
        </div>
      </div>
      <div className="model-index" role="group" aria-label="Choose a hardware concept">
        {PROJECTS.map((item, i) => (
          <button key={item.title} aria-label={item.title} title={item.title} aria-pressed={i === index}
            onClick={() => select(i)} style={{ color: index === i ? accent : undefined }}>
            {pad(i + 1)}
          </button>
        ))}
      </div>
      <style>{`
        .project-stage {
          display: grid; grid-template-columns: 55% minmax(0, 1fr); margin: 0 0 40px;
          border: 1px solid #96caed33; border-radius: 26px; overflow: hidden; isolation: isolate;
        }
        .model-area { display: flex; flex-direction: column; min-width: 0; padding: 20px 12px; }
        .model-caption { display: flex; align-items: center; gap: 9px; padding-inline: 12px; color: var(--aqua); font: 500 11px var(--mono); letter-spacing: .11em; text-transform: uppercase; }
        .model-caption span { margin-left: auto; letter-spacing: .02em; color: #a6bdd5; text-transform: none; }
        .model-viewport { position: relative; display: grid; place-items: center; min-height: clamp(315px, 26vw, 440px); flex: 1; touch-action: pan-y; cursor: grab; }
        .model-viewport > div { position: absolute !important; inset: 0; pointer-events: none !important; }
        .model-viewport canvas { pointer-events: none; }
        .model-simulation { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 36px; margin: 0 12px 12px; font-size: 13px; line-height: 1.4; }
        .model-simulation svg { flex: none; }
        .model-simulation span { color: #c9d8ea; }
        .model-simulation b { margin-right: 5px; font-weight: 600; color: #fff; }
        .model-controls { display: flex; justify-content: center; gap: 7px; }
        .project-stage button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: #bbc9df; min-width: 40px; height: 40px; border: 1px solid #91b9cc3d; border-radius: 12px; font: 500 12px var(--mono); transition: .22s; }
        .project-stage button svg { width: 16px; height: 16px; }
        .project-stage button[aria-pressed=true], .project-stage button:hover { color: var(--aqua); border-color: currentColor; background: #1cc4ff0d; }
        .model-controls button[aria-pressed] { padding: 0 10px; }
        .model-copy { padding: clamp(24px,3vw,46px); border-left: 1px solid #9bbde224; align-self: stretch; perspective: 800px; }
        .model-copy h2 { margin: 20px 0 14px; font: 700 clamp(28px,2.7vw,46px)/1.05 var(--title); letter-spacing: -.05em; }
        .model-copy p { color: #abbcd1; font-size: 14px; line-height: 1.7; }
        .model-copy a { display: inline-flex; gap: 9px; align-items: center; font-size: 14px; font-weight: 700; margin-top: 22px; }
        .model-tech { color: #c9def4; padding: 5px 8px; border: 1px solid #6980975c; border-radius: 6px; font: 500 11px var(--mono); }
        .model-index { grid-column: 1/-1; display: grid; grid-template-columns: repeat(9,minmax(0,1fr)); border-top: 1px solid #9bbde22e; }
        .model-index button { min-width: 0; height: 48px; border: 0; border-radius: 0; border-top: 2px solid transparent; }
        .model-index button:focus-visible { outline-offset: -4px; }
        @media (max-width: 960px) {
          .project-stage { grid-template-columns: 100%; }
          .model-copy { border: 0; border-top: 1px solid #9bbde224; padding: 20px; }
          .model-viewport { min-height: clamp(220px, 65vw, 360px); }
        }
        @media (max-width: 480px) {
          .model-area { padding: 16px 5px; }
          .model-controls { gap: 4px; }
          .model-controls button[aria-pressed] { padding: 0 6px; font-size: 11px; }
          .model-controls button { min-width: 35px; }
        }
      `}</style>
    </div>
  )
}
