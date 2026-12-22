import { useEffect, useRef } from 'react'

// Orthographic chip in board coordinates. X and Y follow the two pin buses; Z is height.
type Point = [number, number]
type Paint = string | CanvasGradient
const tau = Math.PI * 2
const restAngle = .64
const restPitch = .59
const pinCount = 26
const spacing = 11.6
const pinPosition = (index: number) => spacing * (index - (pinCount - 1) / 2)
export const monogram = 'M0 36L8 0H16L23 19L38 0H46L38 36H29L33.5 16L20 32L13.5 15L9 36ZM43 36L51 0H59L70 21L75 0H84L76 36H68L57 15L52 36Z'

function projection(angle: number, pitch: number, elevation: number) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return (x: number, y: number, z = 0): Point => [
    x * cos - y * sin,
    (x * sin + y * cos) * pitch + elevation - z * Math.sqrt(1 - pitch ** 2),
  ]
}

const board = projection(restAngle, restPitch, 66)

function bus(side: number, along: number, out: number): Point {
  switch (side) {
    case 0: return [along, out]
    case 1: return [out, -along]
    case 2: return [-along, -out]
    default: return [-out, along]
  }
}

// Stable routing and solder vias keep the circuit still during rotation and resize.
function makeTraces() {
  return Array.from({ length: pinCount * 4 }, (_, index) => {
    const side = Math.floor(index / pinCount)
    const i = index % pinCount
    const u = pinPosition(i)
    const group = Math.floor(i / 5)
    const bend = 244 + (group * 37 + side * 23) % 85 + Math.abs(u) * .33
    const offset = Math.sign(u) * (42 + Math.abs(group - 2) * 31)
    const end = 480 + (index * 179) % 430
    const at = (x: number, y: number) => board(...bus(side, x, y))
    const points = [at(u, 155), at(u, bend), at(u + offset, bend + Math.abs(offset)),
      at(u + offset, end), at(u + offset * 2, end + Math.abs(offset)), at(u + offset * 2, 1100)]
    if (i % 5 === 1) points.splice(3)
    if (i % 5 === 4) points.splice(2)
    const path = new Path2D()
    path.moveTo(...points[0])
    let length = 0
    for (let j = 1; j < points.length; j++) {
      const [x, y] = points[j]
      path.lineTo(x, y)
      length += Math.hypot(x - points[j - 1][0], y - points[j - 1][1])
    }
    return { path, points, length, index }
  })
}

function gradient(ctx: CanvasRenderingContext2D, start: Point, end: Point, ...colors: string[]) {
  const paint = ctx.createLinearGradient(...start, ...end)
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color))
  return paint
}

function halo(ctx: CanvasRenderingContext2D, [x, y]: Point, size: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size)
  glow.addColorStop(0, color)
  glow.addColorStop(1, '#00afff00')
  ctx.fillStyle = glow
  ctx.fillRect(x - size, y - size, size * 2, size * 2)
}

function drawBoard(ctx: CanvasRenderingContext2D, traces: ReturnType<typeof makeTraces>) {
  halo(ctx, [0, 52], 385, '#008cff42')
  for (const { path, points, index } of traces) {
    ctx.strokeStyle = ['#174362', '#124461', '#1d7095', '#15354a', '#2786a4'][index % 5]
    ctx.lineWidth = index % 5 === 2 ? 1.45 : .9
    ctx.stroke(path)
    const [x, y] = points[points.length - 1]
    ctx.beginPath()
    ctx.arc(x, y, 3.4, 0, tau)
    ctx.fillStyle = '#031323'
    ctx.fill()
    ctx.stroke()
    if (index % 3 === 0) {
      halo(ctx, [x, y], 16, '#00dcff99')
      ctx.fillStyle = '#99ffff'
      ctx.fillRect(x - 1.7, y - 1.7, 3.4, 3.4)
    }
  }
  // Scattered component lights, not a moving starfield.
  for (let i = 1; i < 172; i++) {
    const x = Math.sin(i * 363.39) * 550
    const y = Math.cos(i * 31.99) * 470
    const r = (i % 4 + 1) * .55
    ctx.fillStyle = i % 5 ? '#529cc699' : '#6affff'
    ctx.fillRect(x, y, r, r)
    if (!(i % 5)) halo(ctx, [x, y], 10, '#00d9ff88')
  }
}

function signals(ctx: CanvasRenderingContext2D, traces: ReturnType<typeof makeTraces>, time: number) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.globalCompositeOperation = 'lighter'
  for (const { path, length, index } of traces) {
    if (index % 3 === 1) continue
    const cycle = (time * (128 + index % 6 * 19) + index * 371) % (length + 328)
    if (cycle > length + 88) continue
    const sign = index % 2 ? 1 : -1
    const head = sign > 0 ? cycle : length - cycle
    for (const [width, streak, color] of [
      [13, 42, '#007fff16'], [5, 68, '#00baff44'], [1.6, 92, '#008aff77'],
      [1.8, 34, '#0afaffaf'], [2.3, 8, '#ceffff'],
    ] as const) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.setLineDash([streak, 2000])
      ctx.lineDashOffset = (sign > 0 ? streak : 0) - head
      ctx.stroke(path)
    }
  }
  ctx.restore()
}

function makeLid() {
  const lid = document.createElement('canvas')
  lid.width = lid.height = 900
  const c = lid.getContext('2d')!
  c.scale(3, 3)
  c.translate(150, 150)
  c.fillStyle = gradient(c, [-140, -150], [90, 155], '#344761', '#172539', '#0a1321', '#152237', '#070f1e')
  c.fillRect(-150, -150, 300, 300)
  for (let j = 0; j < 900; j++) {
    c.fillStyle = `rgba(166,214,255,${.035 + Math.sin(j * 523) * .03})`
    c.fillRect(-150, j / 3 - 150, 300, .22)
  }
  for (const inset of [148, 144, 129, 127]) {
    c.strokeStyle = inset % 2 ? '#56779585' : '#061124'
    c.lineWidth = .9
    c.strokeRect(-inset, -inset, inset * 2, inset * 2)
  }
  for (let side = 0; side < 4; side++) {
    c.rotate(Math.PI / 2)
    c.fillStyle = '#7ba4bf'
    c.fillRect(-130, -130, 19, 1.5)
    c.fillRect(-130, -130, 1.5, 19)
    for (let j = 0; j < 20; j++) c.fillRect(55 + j * 3, -139, .85, j % 4 ? 3 : 5)
  }
  c.beginPath()
  c.arc(-110, -110, 5, 0, tau)
  c.fillStyle = '#9dc9dd'
  c.fill()
  c.save()
  c.scale(1.86, 1.86)
  c.translate(-42, -24)
  c.shadowColor = '#00ccff'
  c.shadowBlur = 58
  c.fillStyle = gradient(c, [0, 0], [68, 42], '#ecffff', '#5ffffe', '#00dcff')
  const logo = new Path2D(monogram)
  c.fill(logo)
  c.shadowBlur = 10
  c.fill(logo)
  c.restore()
  c.font = 'bold 10px monospace'
  c.textAlign = 'center'
  c.fillStyle = '#94b9cf'
  c.fillText('M N  —  3 2    /    R E V . 0 1', 0, 67)
  c.fillStyle = '#6686a3'
  for (let i = 0; i < 45; i++) c.fillRect(-47 + i * 2.1, 86, .6 + (i * 7 % 5) * .24, 9)
  return lid
}

function processor(ctx: CanvasRenderingContext2D, lid: HTMLCanvasElement, angle: number, pitch: number,
  lift: number, spread: number, time: number) {
  const project = projection(angle, pitch, 40 - lift + spread * 50)
  function polygon(points: Point[], fill: Paint, outline?: Paint, width = 1) {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (outline) {
      ctx.strokeStyle = outline
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  function slab(radius: number, bottom: number, top: number, face: Paint, edge: Paint, rim: string) {
    const r = radius
    const bevel = 7
    const corners: Point[] = [[-r + bevel, -r], [r - bevel, -r], [r, -r + bevel], [r, r - bevel],
      [r - bevel, r], [-r + bevel, r], [-r, r - bevel], [-r, -r + bevel]]
    const upper = corners.map(([x, y]) => project(x, y, top))
    const lower = corners.map(([x, y]) => project(x, y, bottom))
    upper.forEach((p, i) => {
      const next = (i + 1) % upper.length
      if (p[0] <= upper[next][0]) return
      polygon([lower[i], lower[next], upper[next], p], edge, '#02081188', .7)
      if (i % 2) polygon([lower[i], lower[next], upper[next], p], '#82c9ff30')
    })
    polygon(upper, face, rim, 1.45)
  }
  const metal = gradient(ctx, [-240, 0], [240, 0], '#456480', '#0f1b2d', '#4c6686', '#0d1621', '#364e68', '#122341', '#7497b4')
  const glint = gradient(ctx, [-220, 0], [220, 0], '#729abc', '#e8faff', '#476182', '#aff7ff', '#397699', '#a8e2ff')
  const pins = (front: boolean) => {
    for (let side = 0; side < 4; side++) {
      const near = project(...bus(side, 0, 1))[1] > project(0, 0)[1]
      if (front !== near) continue
      const pin = (x: number, y: number, z: number) => project(...bus(side, x, y), z)
      const paint = gradient(ctx, pin(0, 162, 35), pin(0, 205, 0),
        '#101a2d', '#839eba', '#d3edfc', '#617891', '#16283f', '#67adc9', '#efffff', '#567593')
      const order = pin(1, 0, 0)[1] > pin(0, 0, 0)[1]
      for (let n = 0; n < pinCount; n++) {
        const u = pinPosition(order ? n : pinCount - 1 - n)
        const profile = [[159, 37], [183, 37], [188, 33], [195, 7], [200, 5], [210, 5]]
        const rail = (offset: number) => profile.map(([y, z]) => pin(u + offset, y, z))
        const edge = rail(order ? 3.4 : -3.4)
        polygon([...edge, ...edge.map(([x, y]): Point => [x, y + 4]).reverse()], '#213a55', '#050d1c', .8)
        polygon([...rail(-3.4), ...rail(3.4).reverse()], paint, '#9cd7efaa', .6)
      }
    }
  }
  pins(false)
  slab(168, 7, 16, '#071b32', metal, '#459bbb')
  slab(174, 16, 29, '#152434', metal, '#80c9ef')
  slab(174, 29, 42, '#09172a', '#081420', '#226384')
  pins(true)
  const core = spread * 52
  if (spread > .01) {
    slab(149, 42, 44, '#105575', glint, '#00eaff')
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = '#27ebff80'
      ctx.beginPath()
      ctx.moveTo(...project(...bus(i, 138, 138), 44))
      ctx.lineTo(...project(...bus(i, 138, 138), 64 + core * 2))
      ctx.stroke()
    }
  }
  slab(171, 42 + core, 48 + core, '#003a62', '#037cd8', '#30fcff')
  ctx.save()
  ctx.shadowColor = '#00dcff'
  ctx.shadowBlur = 19
  slab(170, 48 + core, 54 + core, '#157692', '#61ffff', '#e3ffff')
  ctx.restore()
  slab(172, 54 + core, 61 + core, '#103049', metal, '#35d8f9')
  slab(158, 61 + core, 63 + core, '#049fc9', '#08ffff', '#c2ffff')
  const cap = 64 + core * 2
  slab(168, cap, cap + 9, '#050e1c', '#0d1f33', '#869db6')
  slab(166, cap + 9, cap + 19, metal, metal, '#b4d6eb')
  slab(162, cap + 19, cap + 22, '#111c2b', glint, '#739ab1')
  slab(153, cap + 22, cap + 26, '#455975', '#020a18', '#809ab8')
  ctx.save()
  ctx.translate(...project(0, 0, cap + 26))
  ctx.scale(1, pitch)
  ctx.rotate(angle)
  ctx.drawImage(lid, -150, -150, 300, 300)
  ctx.restore()
  for (let side = 0; side < 4; side++) {
    const p = project(...bus(side, Math.sin(time * .85 + side) * 157, 171), 51 + core)
    if (p[1] > project(0, 0, 51 + core)[1]) halo(ctx, p, 53, '#00dcff6e')
  }
}

export default function Processor({ exploded, paused }: { exploded: boolean; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef({ exploded, paused, request: () => {} })
  useEffect(() => {
    Object.assign(controls.current, { exploded, paused })
    controls.current.request()
  }, [exploded, paused])

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const cache = document.createElement('canvas')
    const backdrop = cache.getContext('2d')!
    const traces = makeTraces()
    const lid = makeLid()
    const state = controls.current
    let frame = 0
    let visible = false
    let previous = 0
    let time = 0
    let spread = 0
    let yaw = 0
    let tilt = 0
    let targetYaw = 0
    let targetTilt = 0
    let drag: { x: number; y: number; id: number } | undefined
    let scale = 1
    const request = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    state.request = request
    function draw(now: number) {
      frame = 0
      const delta = Math.min(.06, (now - previous) / 1000)
      previous = now
      if (!state.paused) time += delta
      const blend = state.paused ? 1 : 1 - Math.exp(-delta * 10)
      spread += (Number(state.exploded) - spread) * blend
      yaw += (targetYaw - yaw) * blend
      tilt += (targetTilt - tilt) * blend
      ctx.resetTransform()
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.drawImage(cache, 0, 0)
      ctx.translate(el.width / 2, el.height / 2)
      ctx.scale(scale, scale)
      signals(ctx, traces, time)
      processor(ctx, lid, restAngle + yaw + .05 * Math.sin(time * .58),
        restPitch + tilt + .025 * Math.sin(time * .72), 5 * Math.sin(time * 1.5), spread, time)
      if (!state.paused) request()
    }
    function resize() {
      const ratio = Math.min(window.devicePixelRatio, 1.7)
      cache.width = el.width = Math.round(el.clientWidth * ratio)
      cache.height = el.height = Math.round(el.clientHeight * ratio)
      scale = Math.min(el.width / 1000, el.height / 680)
      backdrop.translate(el.width / 2, el.height / 2)
      backdrop.scale(scale, scale)
      drawBoard(backdrop, traces)
      request()
    }
    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return
      el.setPointerCapture(event.pointerId)
      drag = { x: event.clientX, y: event.clientY, id: event.pointerId }
    }
    function move(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      targetYaw += (event.clientX - drag.x) * .009
      targetTilt = Math.max(-.25, Math.min(.19, targetTilt - (event.clientY - drag.y) * .002))
      drag.x = event.clientX
      drag.y = event.clientY
      request()
    }
    function release() {
      drag = undefined
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') targetYaw += .2
      else if (event.key === 'ArrowLeft') targetYaw -= .2
      else if (event.key === 'Home') targetYaw = targetTilt = 0
      else return
      event.preventDefault()
      request()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    })
    const sizing = new ResizeObserver(resize)
    resize()
    sizing.observe(el)
    observer.observe(el)
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    el.addEventListener('lostpointercapture', release)
    el.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', request)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      sizing.disconnect()
      el.removeEventListener('pointerdown', start)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('lostpointercapture', release)
      el.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', request)
    }
  }, [])
  return <canvas ref={canvas} className="processor" tabIndex={0} role="img"
    aria-label="3D MN microprocessor. Drag or use left and right arrows to rotate. Home resets the angle." />
}
