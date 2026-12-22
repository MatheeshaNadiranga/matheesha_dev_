import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import IdentityHeader from '@/components/IdentityHeader'
import Footer from '@/components/Footer'

const Projects = lazy(() => import('@/pages/Projects'))
const BuildStory = lazy(() => import('@/components/BuildStory'))
const AboutSection = lazy(() => import('@/components/Aboutsection'))
const MyPhoto = lazy(() => import('@/components/MyPhoto'))
const TechBento = lazy(() => import('@/components/TechBento'))
const SkillNetwork = lazy(() => import('@/components/SkillNetwork'))
const RemoteReady = lazy(() => import('@/components/RemoteReady'))
const Earth = lazy(() => import('@/experiment_components/Earth'))
const Connect = lazy(() => import('@/components/Connect'))
const ContactMe = lazy(() => import('@/components/ContactMe'))

// Defer heavy scenes until approached and release their animation loops when far away.
function Section({ children, scene = false }: { children: ReactNode; scene?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const near = useInView(ref, { margin: '400px 0px', once: !scene })
  // Preserve scroll position when a tall WebGL section is unloaded above the reader.
  useEffect(() => {
    const section = ref.current
    if (!section || !scene || !near) return
    const observer = new ResizeObserver(() => {
      section.style.setProperty('--reserved-height', `${section.offsetHeight}px`)
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [near, scene])
  return <div ref={ref} className="portfolio-section">
    {near && <Suspense fallback={null}>{children}</Suspense>}
  </div>
}

export default function Home() {
  const reduced = useReducedMotion()
  const canRender = Boolean(window.WebGL2RenderingContext)
  const showScenes = canRender && !reduced
  return (
    <>
      <IdentityHeader />
      <div id="work">
        <Section><Projects /></Section>
        {canRender && <Section scene><BuildStory /></Section>}
        {showScenes && <Section scene><AboutSection /></Section>}
        <Section><MyPhoto /><TechBento /></Section>
        <Section scene><SkillNetwork /></Section>
        <Section><RemoteReady /></Section>
        {showScenes && <Section scene><Earth /></Section>}
        <Section><Connect /><ContactMe /></Section>
      </div>
      <Footer />
    </>
  )
}
