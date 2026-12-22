import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Activity, Pause, Play, Rotate3d, RotateCcw } from 'lucide-react'

const modes = ['Sine', 'Triangle', 'Pulse'] as const
type Mode = typeof modes[number]
const tau = Math.PI * 2
const defaultAngle = -.38
const defaultPitch = .48

function sample(mode: Mode, phase: number) {
  const value = Math.sin(phase)
  if (mode === 'Triangle') return Math.asin(value) * 2 / Math.PI
  if (mode === 'Pulse') return Math.tanh(15 * (value - .3)) * .78
  return value
}

// Waterfall plot: every row is an earlier slice of the same generated signal.
function drawField(ctx: CanvasRenderingContext2D, angle: number, pitch: number,
  mode: Mode, cycles: number, phase: number) {
  const { width, height } = ctx.canvas
  const yawCos = Math.cos(angle)
  const yawSin = Math.sin(angle)
  const cos = Math.cos(pitch)
  const sin = Math.sin(pitch)
  const depthExtent = .68 * yawCos + Math.abs(yawSin)
  const projectedHeight = (depthExtent * sin + .39 * cos) * 5 / (5 - depthExtent * cos + .39 * sin)
  const scale = Math.min(width / 2.88, height / Math.max(1.69, 2.16 * projectedHeight))
  const amplitude = .29
  const plane = -.39
  const rows = width < 700 ? 21 : 34
  const samples = mode === 'Pulse' ? 250 : 140
  function project(x: number, y: number, z: number): [number, number] {
    const depth = z * yawCos - x * yawSin
    const focal = scale * 5 / (5 - (depth * cos + y * sin))
    return [width * .5 + (x * yawCos + z * yawSin) * focal,
      height * .5 + (depth * sin - y * cos) * focal]
  }
  ctx.clearRect(0, 0, width, height)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 0; i <= 16; i++) {
    const x = i / 8 - 1
    ctx.moveTo(...project(x, plane, -.68))
    ctx.lineTo(...project(x, plane, .68))
  }
  for (let i = 0; i <= 10; i++) {
    const z = i * .136 - .68
    ctx.moveTo(...project(-1, plane, z))
    ctx.lineTo(...project(1, plane, z))
  }
  ctx.strokeStyle = '#508eb566'
  ctx.stroke()
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    const z = -.68 + 1.36 * t
    const front = row === rows
    const path = new Path2D()
    const point = (u: number) => project(2 * u - 1,
      amplitude * sample(mode, u * tau * cycles - phase + (1 - t) * 4.5), z)
    path.moveTo(...point(0))
    for (let i = 1; i <= samples; i++) path.lineTo(...point(i / samples))
    const fill = new Path2D(path)
    fill.lineTo(...project(1, plane, z))
    fill.lineTo(...project(-1, plane, z))
    fill.closePath()
    ctx.fillStyle = front ? '#0cbacf28' : '#060f2238'
    ctx.fill(fill)
    ctx.strokeStyle = front ? '#bfffff' : `hsla(${270 - t * 88}, 96%, 67%, ${.32 + t * .56})`
    ctx.lineWidth = Math.max(1, scale * (front ? .01 : .005))
    ctx.stroke(path)
    if (front) {
      ctx.save()
      ctx.shadowColor = '#00f5ff'
      ctx.shadowBlur = 16
      ctx.stroke(path)
      const head = point((phase / (tau * cycles)) % 1)
      ctx.beginPath()
      ctx.arc(...head, scale * .024, 0, tau)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.restore()
    }
  }
}

export default function SignalLab() {
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<Mode>('Sine')
  const [cycles, setCycles] = useState(2)
  const [playing, setPlaying] = useState<boolean | null>(null)
  const running = playing ?? !reduced
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef({ angle: defaultAngle, pitch: defaultPitch, phase: 0, redraw: () => {} })

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const camera = scene.current
    let visible = false
    let frame = 0
    let last = 0
    function request() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function draw(now: number) {
      frame = 0
      if (!visible || document.hidden) return
      if (running) camera.phase += Math.min(50, now - last) * .0022
      last = now
      drawField(ctx, camera.angle, camera.pitch, mode, cycles, camera.phase)
      if (running) request()
    }
    camera.redraw = request
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio, 1.7)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      request()
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    })
    resize.observe(el)
    observer.observe(el)
    document.addEventListener('visibilitychange', request)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', request)
      observer.disconnect()
      resize.disconnect()
    }
  }, [cycles, mode, running])

  function rotate(dx: number, dy: number) {
    const camera = scene.current
    camera.angle = Math.max(-1.2, Math.min(1.2, camera.angle + dx))
    camera.pitch = Math.max(.12, Math.min(1, camera.pitch + dy))
    camera.redraw()
  }
  const previous = useRef({ x: 0, y: 0 })
  return (
    <motion.section id="signal-lab" aria-label="3D signal lab" className="signal-lab content-wrap"
      initial={{ opacity: 0, y: reduced ? 0 : 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <div className="signal-controls">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-cyan-300">
          <Activity size={18} /> Interactive simulation
        </div>
        <h2>Signal lab</h2>
        <div className="signal-switch" role="group" aria-label="Waveform">
          {modes.map(shape => <button key={shape} aria-pressed={shape === mode} onClick={() => setMode(shape)}>
            {shape}
          </button>)}
        </div>
        <label className="mt-6 block text-sm text-slate-300">
          Cycles per sweep <span aria-hidden="true" className="float-right font-mono text-cyan-300">{cycles}</span>
          <input type="range" min={1} max={6} step={.5} value={cycles} aria-label="Cycles per sweep"
            className="mt-3 w-full accent-cyan-300" onChange={e => setCycles(e.target.valueAsNumber)} />
        </label>
      </div>
      <div className="signal-stage">
        <canvas ref={canvas} tabIndex={0} role="img" data-rotate="true"
          aria-label={`3D ${mode} waveform, ${cycles} cycles. Drag or press arrow keys to rotate.`}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            previous.current = { x: e.clientX, y: e.clientY }
          }}
          onPointerMove={e => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
            rotate((e.clientX - previous.current.x) * .006, (e.clientY - previous.current.y) * .005)
            previous.current = { x: e.clientX, y: e.clientY }
          }}
          onKeyDown={e => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            rotate(e.key === 'ArrowRight' ? .12 : e.key === 'ArrowLeft' ? -.12 : 0,
              e.key === 'ArrowDown' ? .1 : e.key === 'ArrowUp' ? -.1 : 0)
          }} />
        <div className="flex items-center justify-center gap-3 text-slate-300">
          <span className="flex items-center gap-2 font-mono text-xs"><Rotate3d size={16} /> Drag to rotate</span>
          <button aria-label="Reset signal view" onClick={() => {
            scene.current.angle = defaultAngle
            scene.current.pitch = defaultPitch
            scene.current.redraw()
          }}><RotateCcw size={16} /></button>
          <button aria-label={running ? 'Pause waveform' : 'Play waveform'} onClick={() => setPlaying(!running)}>
            {running ? <Pause size={16} /> : <Play size={16} />}
          </button>
        </div>
      </div>
      <style>{`
        .signal-lab {
          display: grid; grid-template-columns: minmax(245px, 32%) 1fr; align-items: center;
          gap: 5%; padding: 40px 4%; border-block: 1px solid #8ab7d931;
        }
        .signal-lab h2 { font: 700 clamp(36px,4vw,70px)/1.2 var(--title); letter-spacing: -.055em; margin: 14px 0 26px; }
        .signal-switch { display:flex; padding: 4px; background: #071a2870; border: 1px solid #7197bd45; border-radius: 12px; }
        .signal-switch button { flex: 1; font: 500 13px var(--mono); padding: 12px 4px; border-radius: 8px; transition: .22s; }
        .signal-switch button[aria-pressed=true] { color: #04121b; background: var(--aqua); }
        .signal-stage { min-width: 0; }
        .signal-stage canvas { display: block; width: 100%; height: clamp(240px,30vw,510px); touch-action: pan-y; cursor: grab; }
        .signal-stage button { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; border: 1px solid #7197bd55; }
        .signal-stage button:hover { color: var(--aqua); border-color: currentColor; }
        @media (max-width: 800px) {
          .signal-lab { grid-template-columns: 1fr; gap: 16px; padding: 32px 3%; }
          .signal-stage canvas { height: min(62vw,380px); }
        }
      `}</style>
    </motion.section>
  )
}
