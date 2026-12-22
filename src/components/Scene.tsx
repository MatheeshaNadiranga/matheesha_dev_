import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { useInView, useReducedMotion } from 'framer-motion'

type SceneProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
  distance?: number
  fov?: number
}

// WebGL is created only near the viewport and stops drawing when it is offscreen.
export default function Scene({ children, distance = 11, fov = 34, ...props }: SceneProps) {
  const box = useRef<HTMLDivElement>(null)
  const near = useInView(box, { margin: '300px 0px' })
  const visible = useInView(box)
  const reduced = useReducedMotion()
  const native = window.devicePixelRatio || 1
  const [resolution, setResolution] = useState(1.25)
  return (
    <div ref={box} {...props}>
      {near && (
        <Canvas camera={{ position: [0, 0, distance], fov }} dpr={Math.min(native, resolution)}
          frameloop={visible && !reduced ? 'always' : 'demand'} gl={{ alpha: true, antialias: true }}>
          <PerformanceMonitor flipflops={3} onIncline={() => setResolution(1.6)}
            onDecline={() => setResolution(.85)} onFallback={() => setResolution(.85)} />
          <hemisphereLight args={['#dcf4ff', '#4c5b84', 1.7]} />
          <directionalLight position={[4, 7, 5]} intensity={2.4} />
          <directionalLight position={[-5, 1, -4]} color="#3fd8ff" intensity={3} />
          {children}
        </Canvas>
      )}
    </div>
  )
}
