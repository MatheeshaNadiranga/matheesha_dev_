import { useRef, useState, type PointerEvent } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PROJECTS, type Project } from '@/data/projects'
import { ProjectImage } from './ProjectModal'

const count = PROJECTS.length
const wrap = (n: number) => ((n % count) + count) % count

// Signed distance from the centre card, taking the shorter way round the ring.
function distance(index: number, position: number) {
  const d = wrap(index - position)
  return d > count / 2 ? d - count : d
}

type CardProps = {
  project: Project
  index: number
  active: boolean
  position: MotionValue<number>
  onPick: () => void
}

function DeckCard({ project, index, active, position, onPick }: CardProps) {
  const transform = useTransform(position, value => {
    const d = distance(index, value)
    const near = Math.min(1, Math.abs(d))
    const beyond = Math.max(0, Math.abs(d) - 1)
    const side = Math.sign(d)
    return `translate3d(${side * (near * 66 + beyond * 30)}%, ${beyond * 1.5}%, ${-near * 190 - beyond * 170}px) `
      + `rotateY(${-side * near * 46}deg)`
  })
  const opacity = useTransform(position, value => Math.max(0, Math.min(1, 3.4 - Math.abs(distance(index, value)))))
  const shade = useTransform(position, value => Math.min(.72, Math.abs(distance(index, value)) * .42))
  const zIndex = useTransform(position, value => 100 - Math.round(Math.abs(distance(index, value)) * 10))
  const visibility = useTransform(opacity, value => value > .01 ? 'visible' : 'hidden')
  return (
    <motion.button className={`deck-card group${active ? ' active' : ''}`} onClick={onPick}
      style={{ transform, opacity, zIndex, visibility }} tabIndex={active ? 0 : -1} aria-hidden={!active}
      aria-label={`Open details for ${project.title}`}>
      <span className="deck-photo"><ProjectImage project={project} /></span>
      <span className="deck-copy">
        <strong>{project.title}</strong>
        <span className="deck-text">{project.description}</span>
        <span className="deck-tech">{project.tech.slice(0, 3).map(tech => <i key={tech}>{tech}</i>)}</span>
      </span>
      <motion.span className="deck-shade" style={{ opacity: shade }} />
    </motion.button>
  )
}

export default function ProjectDeck({ onOpen }: { onOpen: (project: Project) => void }) {
  const reduced = Boolean(useReducedMotion())
  const target = useMotionValue(0)
  const spring = useSpring(target, { stiffness: 150, damping: 25 })
  const [active, setActive] = useState(0)
  const drag = useRef({ x: 0, from: 0, down: false, moved: false })
  useMotionValueEvent(target, 'change', value => setActive(wrap(Math.round(value))))

  const step = (amount: number) => target.set(Math.round(target.get()) + amount)
  const pick = (index: number) => {
    const d = distance(index, Math.round(target.get()))
    if (d) step(d)
    else onOpen(PROJECTS[index])
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current.down) return
    drag.current.down = false
    if (!drag.current.moved) return
    // A short flick is enough to move one card.
    const travel = target.get() - drag.current.from
    const flick = Math.abs(travel) > .16 && Math.abs(travel) < .5 ? Math.sign(travel) : Math.round(travel)
    target.set(drag.current.from + flick)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <div className="project-deck" role="region" aria-roledescription="carousel" aria-label="Projects"
      onKeyDown={event => {
        if (event.key === 'ArrowRight') step(1)
        if (event.key === 'ArrowLeft') step(-1)
      }}>
      <div className="deck-stage" onDragStart={event => event.preventDefault()}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return
          drag.current = { x: event.clientX, from: Math.round(target.get()), down: true, moved: false }
        }}
        onPointerMove={event => {
          if (!drag.current.down) return
          const dx = event.clientX - drag.current.x
          if (!drag.current.moved && Math.abs(dx) < 7) return
          if (!drag.current.moved) event.currentTarget.setPointerCapture(event.pointerId)
          drag.current.moved = true
          target.set(drag.current.from - dx / 300)
        }}
        onPointerUp={release} onPointerCancel={release}>
        <div className="deck-floor" aria-hidden="true" />
        {PROJECTS.map((project, i) => (
          <DeckCard key={project.title} project={project} index={i} active={i === active}
            position={reduced ? target : spring} onPick={() => pick(i)} />
        ))}
      </div>
      <div className="deck-controls">
        <button className="deck-arrow" aria-label="Previous project" onClick={() => step(-1)}><ArrowLeft /></button>
        <div className="deck-rail">
          {PROJECTS.map(({ title }, i) => (
            <button key={title} className={i <= active ? 'powered' : ''} aria-label={`Show ${title}`}
              aria-current={i === active} onClick={() => step(distance(i, Math.round(target.get())))} />
          ))}
        </div>
        <button className="deck-arrow" aria-label="Next project" onClick={() => step(1)}><ArrowRight /></button>
        <Link to="/projects">All projects <ArrowUpRight /></Link>
      </div>
      <p className="sr-only" aria-live="polite">{PROJECTS[active].title}</p>
      <style>{`
        .project-deck { position: relative; margin-top: clamp(30px, 6svh, 70px); }
        .deck-stage { position: relative; height: 510px; display: grid; place-items: center; perspective: 1250px; perspective-origin: 50% 38%; touch-action: pan-y; user-select: none; overflow-x: clip; }
        .deck-floor { position: absolute; left: 50%; bottom: -40px; width: 860px; height: 150px; margin-left: -430px; background: radial-gradient(closest-side, #1fc9ff38, transparent 62%), repeating-radial-gradient(closest-side, transparent 0 13%, #45e6ff40 13.4% 13.9%, transparent 14.4%); mask-image: radial-gradient(closest-side, black 40%, transparent); }
        .deck-card { position: absolute; width: min(430px, 78vw); height: 440px; display: flex; flex-direction: column; text-align: left; overflow: hidden; border: 1px solid #8dc4e640; border-radius: 22px; background: #07111d; will-change: transform; }
        .deck-card.active { border-color: #45e6ff8c; box-shadow: 0 24px 80px -24px #14c8ff66; }
        .deck-photo { position: relative; display: block; flex: none; height: 208px; overflow: hidden; background: #04182b; }
        .deck-copy { display: flex; flex-direction: column; flex: 1; padding: 20px 22px 22px; }
        .deck-copy strong { font: 700 24px/1.12 var(--title); letter-spacing: -.035em; color: #fff; }
        .deck-text { display: -webkit-box; margin-top: 10px; overflow: hidden; color: #b3c3d5; font-size: 14px; line-height: 1.6; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
        .deck-tech { display: flex; flex-wrap: wrap; gap: 7px; margin-top: auto; }
        .deck-tech i { padding: 4px 8px; border: 1px solid #7fa6c44d; border-radius: 6px; color: #cfe6f7; font: 500 11px var(--mono); }
        .deck-shade { position: absolute; inset: 0; background: #02060c; pointer-events: none; }
        .deck-controls { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 26px; }
        .deck-arrow { display: grid; place-items: center; width: 46px; height: 46px; border: 1px solid #86aecb55; border-radius: 12px; color: #dcecfa; transition: .2s; }
        .deck-arrow:hover { color: var(--aqua); border-color: var(--aqua); }
        .deck-rail { display: flex; }
        .deck-rail button { position: relative; width: 34px; height: 44px; }
        .deck-rail button::before { content: ''; position: absolute; left: 0; right: 0; top: 21px; height: 2px; background: #6d8aa34d; transition: background .3s; }
        .deck-rail button:first-child::before { left: 50%; }
        .deck-rail button:last-child::before { right: 50%; }
        .deck-rail button::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; border-radius: 50%; background: #0a1522; border: 2px solid #6d8aa3; transform: translate(-50%, -50%); transition: .3s; }
        .deck-rail .powered::before { background: var(--aqua); }
        .deck-rail .powered::after { border-color: var(--aqua); }
        .deck-rail [aria-current=true]::before { right: 50%; }
        .deck-rail [aria-current=true]::after { width: 16px; height: 16px; background: var(--aqua); box-shadow: 0 0 18px var(--aqua); }
        .deck-controls a { display: flex; align-items: center; gap: 8px; margin-left: 16px; color: var(--aqua); font-size: 14px; font-weight: 700; }
        .deck-controls svg { width: 18px; height: 18px; }
        @media (max-width: 700px) {
          .deck-stage { height: 470px; }
          .deck-card { height: 420px; }
          .deck-photo { height: 180px; }
          .deck-copy strong { font-size: 21px; }
          .deck-controls { flex-wrap: wrap; gap: 8px; }
          .deck-rail button { width: 24px; }
          .deck-controls a { flex-basis: 100%; justify-content: center; min-height: 44px; margin: 0; }
        }
      `}</style>
    </div>
  )
}
