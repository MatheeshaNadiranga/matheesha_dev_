import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion'
import { CircuitBoard, Cpu, FileCode2, PackageCheck, PencilRuler, type LucideIcon } from 'lucide-react'
import Scene from './Scene'
import BuildScene from './BuildScene'

type Step = { title: string; text: string; tools: string[]; icon: LucideIcon }

const steps: Step[] = [
  {
    title: 'Draw the circuit',
    text: 'Inputs, power and communication come first. Each block of the schematic is worked out before any board exists.',
    tools: ['Altium Designer', 'KiCad'],
    icon: PencilRuler,
  },
  {
    title: 'Route the board',
    text: 'The schematic becomes a PCB, with copper routed from the controller out to every connector and part.',
    tools: ['PCB layout', 'Gerber output'],
    icon: CircuitBoard,
  },
  {
    title: 'Place the parts',
    text: 'The controller, display, radio, power stage and terminals are fitted and soldered.',
    tools: ['Prototyping', 'Soldering'],
    icon: Cpu,
  },
  {
    title: 'Load the firmware',
    text: 'Embedded C brings the hardware up: reading inputs, running the control loop and talking to other devices.',
    tools: ['STM32', 'ESP32', 'Embedded C'],
    icon: FileCode2,
  },
  {
    title: 'Test the finished device',
    text: 'Signals are checked on the bench, then the board goes into its enclosure, connected and running.',
    tools: ['Oscilloscope', 'SolidWorks'],
    icon: PackageCheck,
  },
]

export default function BuildStory() {
  const section = useRef<HTMLElement>(null)
  const reduced = Boolean(useReducedMotion())
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', value => {
    setActive(Math.min(steps.length - 1, Math.floor(value * 5.25)))
  })
  function jump(index: number) {
    const element = section.current
    if (!element || reduced) return
    const top = element.getBoundingClientRect().top + window.scrollY
    const distance = element.offsetHeight - window.innerHeight
    // Stop near the end of a step, where its part of the build is complete.
    window.scrollTo({ top: top + distance * Math.min(1, (index + .85) / 5.25), behavior: 'smooth' })
  }

  return (
    <section ref={section} className={`build-story${reduced ? ' is-static' : ''}`} aria-labelledby="build-title">
      <div className="build-pin">
        <div className="build-copy">
          <h2 id="build-title">From schematic to <span>working device</span></h2>
          <ol>
            {steps.map(({ title, text, tools, icon: Icon }, i) => {
              const open = reduced || i === active
              return (
                <li key={title} className={open ? 'open' : ''}>
                  <button onClick={() => jump(i)} aria-current={!reduced && i === active ? 'step' : undefined}>
                    <Icon aria-hidden="true" />{title}
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : .35 }}>
                        <p>{text}</p>
                        <div className="build-tools">{tools.map(tool => <span key={tool}>{tool}</span>)}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>
        </div>
        <Scene className="build-scene" role="img" distance={10.4}
          aria-label="A circuit being drawn, routed, assembled, programmed and enclosed as you scroll">
          <BuildScene progress={scrollYProgress} reduced={reduced} />
        </Scene>
      </div>
      <style>{`
        .build-story { position: relative; height: 560svh; }
        .build-story.is-static { height: auto; }
        .build-pin {
          position: sticky; top: 0; height: 100svh; display: grid; align-items: center;
          grid-template-columns: minmax(320px, 36%) minmax(0, 1fr); gap: 3%;
          width: min(94%, 1460px); margin: auto; padding-top: var(--header);
        }
        .is-static .build-pin { position: relative; height: auto; min-height: 100svh; }
        .build-copy h2 { font: 700 clamp(34px, 3.7vw, 60px)/1.02 var(--title); letter-spacing: -.05em; margin-bottom: clamp(18px, 4svh, 42px); text-wrap: balance; }
        .build-copy h2 span { color: var(--aqua); }
        .build-copy li { position: relative; padding-left: 26px; border-left: 2px solid #9fc8e226; }
        .build-copy li::before { content: ''; position: absolute; left: -2px; top: 0; bottom: 0; width: 2px; background: var(--aqua); box-shadow: 0 0 14px #2be2ffaa; transform: scaleY(0); transform-origin: top; transition: transform .4s; }
        .build-copy li.open::before { transform: scaleY(1); }
        .build-copy button { display: flex; align-items: center; gap: 13px; width: 100%; min-height: 46px; text-align: left; font-size: 17px; font-weight: 650; color: #93a6bb; transition: color .25s; }
        .build-copy button svg { width: 19px; }
        .build-copy button:hover, .build-copy li.open button { color: #fff; }
        .build-copy li.open button svg { color: var(--aqua); }
        .build-copy li > div { overflow: hidden; }
        .build-copy p { color: #b3c3d5; font-size: 15px; line-height: 1.7; max-width: 40ch; padding-left: 32px; }
        .build-tools { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 0 16px 32px; }
        .build-tools span { font: 500 12px var(--mono); color: #cfe6f7; padding: 5px 9px; border: 1px solid #7fa6c44d; border-radius: 6px; }
        .build-scene { height: 100%; min-height: 0; min-width: 0; }
        .is-static .build-scene { height: 70svh; }
        @media (max-width: 960px) {
          .build-pin { grid-template-columns: 100%; grid-template-rows: auto minmax(0, 1fr); gap: 0; align-items: start; width: 88%; padding-bottom: 12px; }
          .build-copy { order: 0; padding-top: 18px; }
          .build-copy h2 { font-size: clamp(27px, 7.6vw, 46px); margin-bottom: 14px; }
          .build-story:not(.is-static) .build-copy li:not(.open) { display: none; }
          .build-copy li { padding-left: 14px; }
          .build-copy p, .build-tools { padding-left: 0; }
          .build-copy p { font-size: 14px; line-height: 1.6; }
          .build-tools { padding-bottom: 4px; }
          .build-copy button { min-height: 36px; }
          .build-scene { margin-bottom: var(--dock-space, 0px); height: calc(100% - var(--dock-space, 0px)); }
        }
      `}</style>
    </section>
  )
}
