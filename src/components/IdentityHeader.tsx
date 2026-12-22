import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import {
  ArrowDown, ArrowUpRight, Box, ChevronRight, Github, Layers3, Linkedin, Mail,
  MapPin, Pause, Play, Rotate3d, UserRound,
} from 'lucide-react'
import { contact } from '@/data/social_links'
import Processor from './Processor'
import SignalLab from './SignalLab'
import portrait from '../assets/matheesha.jpg'

const roles = ['Embedded Systems Engineer', 'Electronics Engineer', 'Software Engineer', 'PCB Design Engineer']
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function LocalTime() {
  const [time, setTime] = useState(() => clock.format(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setTime(clock.format(new Date())), 1000)
    return () => clearInterval(timer)
  }, [])
  return <span className="local-time">{time}</span>
}

function Role({ paused }: { paused: boolean }) {
  const [role, setRole] = useState(0)
  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => setRole(index => (index + 1) % roles.length), 4200)
    return () => clearInterval(timer)
  }, [paused])
  return <div className="engineer-role"><ChevronRight strokeWidth={3} />
    <span key={role}>{roles[role]}</span><i />
  </div>
}

export default function IdentityHeader() {
  const reduced = useReducedMotion()
  const [stopped, setStopped] = useState<boolean | null>(null)
  const paused = stopped ?? Boolean(reduced)
  const [exploded, setExploded] = useState(false)
  return (
    <>
    <section aria-label="Introduction" className={'intro' + (paused ? ' stopped' : '')}>
      <div className="content-wrap intro-main">
        <div className="intro-copy">
          <div className="availability">
            <img src={portrait} alt="Matheesha Nadiranga" width={60} height={60}
              className="size-12 rounded-full border border-cyan-200/40 object-cover sm:size-15" />
            <i />Available for work
          </div>
          <h1><span>Matheesha</span><span>Nadiranga</span></h1>
          <Role paused={paused} />
          <p>I design custom PCBs, write firmware, and build the software that brings embedded systems to life.</p>
          <div className="actions">
            <Link to="/projects">View projects <ArrowUpRight size={19} /></Link>
            <Link to="/about"><UserRound size={17} /> About me</Link>
          </div>
        </div>
        <div className="chip-stage">
          <Processor paused={paused} exploded={exploded} />
          <div className="chip-tools">
            <span><Rotate3d />Drag to rotate</span>
            <button onClick={() => setExploded(!exploded)} aria-pressed={exploded}>
              {exploded ? <Box /> : <Layers3 />} {exploded ? 'Assemble' : 'Explode'}
            </button>
            <button onClick={() => setStopped(!paused)} aria-label={paused ? 'Play animation' : 'Pause animation'}>
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </div>
      </div>
      <div className="content-wrap intro-foot">
        <div className="socials">
          <a href={contact.github} aria-label="GitHub" target="_blank" rel="noreferrer"><Github /></a>
          <a href={contact.linkedin} aria-label="LinkedIn" target="_blank" rel="noreferrer"><Linkedin /></a>
          <a href={'mailto:' + contact.email} aria-label="Email"><Mail /></a>
        </div>
        <a className="explore" href="#signal-lab"><ArrowDown size={16} /> Scroll to explore</a>
        <div className="location"><MapPin size={16} /> Galle, Sri Lanka <LocalTime /></div>
      </div>
    </section>
    <SignalLab />
    </>
  )
}
