import { lazy, Suspense, useLayoutEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import SideNav from '../components/SideNav'
import Home from '@/app/Home'

const About = lazy(() => import('@/pages/About'))
const DetailedProjects = lazy(() => import('@/pages/DetailedProjects'))
const Experience = lazy(() => import('@/pages/Experience'))
const Connect = lazy(() => import('@/components/Connect'))
const ContactMe = lazy(() => import('@/components/ContactMe'))

export default function Navigation() {
  const location = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.key])
  return (
    <div className="min-h-dvh text-white selection:bg-cyan-500/30">
      <SideNav />
      <main key={location.pathname} className={location.pathname === '/' ? '' : 'inner-page'}>
        <Suspense fallback={<div className="loader" role="status">Loading…</div>}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/projects" element={<DetailedProjects />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/contact" element={<><Connect /><ContactMe /></>} />
          </Routes>
        </Suspense>
        <motion.div className="route-beam" initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 0 }} transition={{ duration: .7 }} />
      </main>
    </div>
  )
}
