import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const cursorStyles = `
  @media (prefers-reduced-motion: no-preference) {
    [data-contact-form] > div, [data-destination], .skill-ribbon-item, footer a,
    .page-dock svg, .socials a, [data-depth=discipline], [data-depth=social] svg {
      transition: transform .36s cubic-bezier(.2,.8,.22,1), color .25s, box-shadow .3s, border-color .2s;
    }
    [data-contact-form] > div:focus-within {
      transform: perspective(950px) translateZ(12px) translateY(-2px);
    }
    [data-contact-form] > div:focus-within label { color: var(--aqua); }
    [data-destination][aria-pressed=true] {
      transform: perspective(640px) rotateY(-9deg) translateZ(12px);
      box-shadow: 0 5px 22px #0eddfa1c;
    }
    [data-depth=social]:hover svg, .page-dock a:hover svg, .socials a:hover, footer a:hover {
      transform: perspective(260px) rotateY(-22deg) rotateZ(-8deg) translateZ(38px);
    }
    .skill-ribbon-item:hover {
      transform: perspective(450px) rotateX(10deg) rotateY(-14deg) translateZ(20px);
    }
    @supports (animation-timeline: view()) {
      .portfolio-section > section h2:not(.model-copy h2), .inner-page > section > div > h2,
      [data-contact-form] > div, footer h3 {
        animation: depth-enter linear both;
        animation-timeline: view();
        animation-range: entry 0% cover 22%;
      }
      @keyframes depth-enter {
        from { rotate: x 28deg; translate: 0 16px; }
        to { rotate: x 0deg; translate: 0 0; }
      }
    }
  }
  #selected-work article {
    transition-property: border-color, background-color, box-shadow;
  }
  @media (hover: hover) and (pointer: fine) {
    #selected-work article:hover { box-shadow: 0 16px 48px #0088cc20; }
  }
  .signal-pointer {
    position: fixed; inset: 0; pointer-events: none; z-index: 100000;
    overflow: hidden; color: var(--aqua); opacity: 0;
  }
  .signal-pointer > * { position: absolute; left: 0; top: 0; }
  .signal-pointer .spark { width: 6px; height: 6px; margin: -3px; border-radius: 50%; background: currentColor; }
  .signal-pointer .spark:first-child { background: white; box-shadow: 0 0 3px #042338, 0 0 9px #30e7ff; z-index: 2; }
  .signal-pointer .reticle { width: 32px; height: 32px; margin: -16px; }
  .signal-pointer .reticle::before, .signal-pointer .reticle::after {
    content: ''; position: absolute; inset: 0; border-radius: 50%; border: 1px solid #59e3ff93;
    transition: inset .25s, border-color .25s, background .25s;
  }
  .signal-pointer .reticle::after { inset: -4px; border-color: transparent; }
  .signal-pointer[data-mode=link] .reticle::before { inset: -6px; border-color: #54efff; background: #12d9ff0a; }
  .signal-pointer[data-mode=drag] .reticle::before { inset: -10px; border-color: #b398ff; }
  .signal-pointer:not([data-mode=idle]) .reticle::after {
    inset: -11px; border: 2px solid transparent; border-inline-color: currentColor;
    animation: track-signal 2s linear infinite;
  }
  .signal-pointer[data-mode=drag] .reticle::after { inset: -15px; }
  .signal-pointer[data-pressed=true] .reticle::before { inset: 6px; background: #23eaff32; }
  .signal-pointer .burst { width: 14px; height: 14px; border-radius: 50%; border: 1px solid currentColor; }
  @keyframes track-signal { to { transform: rotate(360deg); } }
  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
    html.signal-active body, html.signal-active body * { cursor: none !important; }
    html.signal-active .signal-pointer { opacity: 1; }
  }
`

export default function CustomCursor() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = root.current!
    const enabled = window.matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)')
    const trail = Array.from(host.querySelectorAll<HTMLElement>('.spark'), element => ({ element, x: 0, y: 0 }))
    const reticle = host.querySelector<HTMLElement>('.reticle')!
    let x = 0
    let y = 0
    let active = false
    let frame = 0
    let previous = 0

    function render(now: number) {
      frame = 0
      const seconds = Math.min(.04, (now - previous) / 1000)
      previous = now
      const follow = 1 - Math.exp(-seconds * 48)
      let lastX = x
      let lastY = y
      for (const [i, dot] of trail.entries()) {
        dot.x += (lastX - dot.x) * (i ? follow : 1)
        dot.y += (lastY - dot.y) * (i ? follow : 1)
        const position = `translate3d(${dot.x}px, ${dot.y}px, 0)`
        dot.element.style.transform = `${position} scale(${1 - i / trail.length})`
        if (i === 3) reticle.style.transform = position
        lastX = dot.x
        lastY = dot.y
      }
      if (Math.hypot(lastX - x, lastY - y) > .25) frame = requestAnimationFrame(render)
    }

    function hide() {
      active = false
      document.documentElement.classList.remove('signal-active')
      cancelAnimationFrame(frame)
      frame = 0
      host.dataset.pressed = 'false'
    }

    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType !== 'mouse') return hide()
      const target = event.target
      if (!(target instanceof Element) || target.closest('input, textarea, select, [contenteditable], iframe')) return hide()
      x = event.clientX
      y = event.clientY
      if (!active) {
        active = true
        for (const dot of trail) {
          dot.x = x
          dot.y = y
        }
        document.documentElement.classList.add('signal-active')
      }
      const mode = target.closest('.processor, [data-rotate]') ? 'drag'
        : target.closest('a, button, [role=button], .cursor-pointer') ? 'link' : 'idle'
      if (host.dataset.mode !== mode) host.dataset.mode = mode
      if (!frame) frame = requestAnimationFrame(render)
    }

    function press(event: PointerEvent) {
      move(event)
      if (!active) return
      host.dataset.pressed = 'true'
      const pulse = document.createElement('span')
      pulse.className = 'burst'
      pulse.style.left = `${x - 7}px`
      pulse.style.top = `${y - 7}px`
      host.append(pulse)
      const animation = pulse.animate([
        { transform: 'scale(.5)', opacity: 1 },
        { transform: 'scale(5)', opacity: 0 },
      ], { duration: 420, easing: 'ease-out' })
      animation.onfinish = () => pulse.remove()
    }

    const events = new AbortController()
    const options = { signal: events.signal, passive: true }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerdown', press, options)
    window.addEventListener('pointerup', () => { host.dataset.pressed = 'false' }, options)
    window.addEventListener('pointercancel', hide, options)
    document.documentElement.addEventListener('pointerleave', hide, options)
    window.addEventListener('blur', hide, options)
    enabled.addEventListener('change', hide, options)
    return () => {
      events.abort()
      hide()
    }
  }, [])

  return createPortal(<>
    <style>{cursorStyles}</style>
    <div className="signal-pointer" ref={root} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <i className="spark" key={i} style={{ opacity: i ? .65 - i * .06 : 1 }} />
      ))}
      <span className="reticle" />
    </div>
  </>, document.body)
}
