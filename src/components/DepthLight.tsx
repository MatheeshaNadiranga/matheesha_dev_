import { useEffect, useRef } from 'react'
import { motion, useMotionTemplate, useReducedMotion, useSpring } from 'framer-motion'

// Attach to the nearest card, leaving its existing Framer transform free for scroll reveals.
export default function DepthLight({ strength = 5 }: { strength?: number }) {
  const light = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const spring = { stiffness: 185, damping: 21, mass: .58 }
  const x = useSpring(50, spring)
  const y = useSpring(50, spring)
  const opacity = useSpring(0, spring)
  const background = useMotionTemplate`radial-gradient(340px at ${x}% ${y}%, #51edff2b, #648aff08 56%, transparent 100%)`

  useEffect(() => {
    const card = light.current?.closest<HTMLElement>('article, [data-depth]')
    if (!card || reduced) return
    const rotate = () => {
      const rx = (50 - y.get()) * strength / 50
      const ry = (x.get() - 50) * strength / 50
      const magnitude = Math.hypot(rx, ry)
      card.style.rotate = magnitude > .001 ? `${rx} ${ry} 0 ${magnitude}deg` : '' 
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !card) return
      const bounds = card.getBoundingClientRect()
      x.set(100 * (event.clientX - bounds.left) / bounds.width)
      y.set(100 * (event.clientY - bounds.top) / bounds.height)
      opacity.set(1)
    }
    function reset() {
      x.set(50)
      y.set(50)
      opacity.set(0)
    }
    const stopX = x.on('change', rotate)
    const stopY = y.on('change', rotate)
    card.addEventListener('pointermove', move)
    card.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
    return () => {
      card.removeEventListener('pointermove', move)
      card.removeEventListener('pointerleave', reset)
      window.removeEventListener('blur', reset)
      stopX()
      stopY()
      card.style.removeProperty('rotate')
    }
  }, [opacity, reduced, strength, x, y])

  return <motion.div ref={light} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20"
    style={{ background, opacity: reduced ? 0 : opacity, borderRadius: 'inherit' }} />
}
