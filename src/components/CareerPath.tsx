import { useEffect, useState } from 'react'
import { useReducedMotion, type MotionValue } from 'framer-motion'
import CareerScene from './CareerScene'
import Scene from './Scene'

const stacked = '(max-width: 1100px)'
const canRender = Boolean(window.WebGL2RenderingContext)

// Follows the timeline on desktop; on smaller screens it plays above it.
export default function CareerPath({ progress }: { progress: MotionValue<number> }) {
  const reduced = Boolean(useReducedMotion())
  const [cycle, setCycle] = useState(() => matchMedia(stacked).matches)
  useEffect(() => {
    const query = matchMedia(stacked)
    const update = () => setCycle(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return (
    <div className="career-path">
      {canRender && (
        <Scene className="career-scene" distance={9.5} role="img"
          aria-label="A winding path past a circuit board, a robot arm, code panels and an assembled device">
          <CareerScene progress={progress} cycle={cycle} reduced={reduced} />
        </Scene>
      )}
      <style>{`
        .career-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(380px, 40%); column-gap: 3%; }
        .career-path { grid-area: 1 / 2; }
        .career-scene { position: sticky; top: var(--header); height: calc(100svh - var(--header)); mask-image: linear-gradient(transparent, black 14%, black 86%, transparent), linear-gradient(90deg, transparent, black 12%, black 88%, transparent); mask-composite: intersect; }
        @media (max-width: 1100px) {
          .career-layout { grid-template-columns: 100%; }
          .career-path { grid-area: auto; }
          .career-scene { position: relative; top: 0; height: min(92vw, 440px); margin-bottom: 18px; }
        }
      `}</style>
    </div>
  )
}
