import { Link, NavLink } from 'react-router-dom'
import { motion, useScroll, useSpring } from 'framer-motion'
import { ArrowUpRight, BriefcaseBusiness, FolderCode, House, UserRound } from 'lucide-react'
import Background from './Background'
import CustomCursor from './CustomCursor'

const links = [
  { label: 'Home', path: '/', icon: House },
  { label: 'About', path: '/about', icon: UserRound },
  { label: 'Projects', path: '/projects', icon: FolderCode },
  { label: 'Experience', path: '/experience', icon: BriefcaseBusiness },
]

const navigationStyles = `
  .portfolio-name {
    font: 700 clamp(16px, 2vw, 23px)/1.1 var(--title);
    letter-spacing: -.045em;
    white-space: nowrap;
  }
  .portfolio-name span { color: var(--aqua); }
  .page-dock {
    position: fixed;
    z-index: 44;
    display: flex;
    flex-direction: column;
    left: clamp(12px, 1.4vw, 30px);
    top: 50%;
    transform: translateY(-50%);
    padding: 9px 7px;
    gap: 10px;
    background: #06101bd9;
    backdrop-filter: blur(18px);
    border: 1px solid #9ecbff29;
    border-radius: 22px;
    box-shadow: 0 12px 40px #0005;
  }
  .page-dock a {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    width: 46px;
    height: 48px;
    color: #a9b9cb;
    transition: color .2s;
  }
  .page-dock a:hover, .page-dock a:focus-visible, .page-dock a.active { color: var(--aqua); }
  .dock-highlight {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(140deg, #01def525, #4498ff12);
    border: 1px solid #36e5ff40;
  }
  .dock-label { font-weight: 600; }
  @media (min-width: 1101px) and (hover: hover) and (pointer: fine) {
    .dock-label {
      position: absolute;
      left: calc(100% + 16px);
      background: #07101f;
      color: #e4f6ff;
      border: 1px solid #9ecbff33;
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 13px;
      pointer-events: none;
      opacity: 0;
      transform: translateX(-5px);
      transition: opacity .18s, transform .18s;
    }
    .page-dock a:is(:hover, :focus-visible) .dock-label {
      opacity: 1;
      transform: translateX(0);
    }
    .page-dock ~ main .intro-main { width: min(calc(100% - 194px), 86%, 1460px); }
    .page-dock ~ main.inner-page > section,
    .page-dock ~ main .portfolio-section { padding-left: max(98px, 6%); }
  }
  @media (max-width: 1100px), (hover: none), (pointer: coarse) {
    :root { --dock-space: calc(88px + env(safe-area-inset-bottom, 0px)); }
    html { scroll-padding-bottom: var(--dock-space); }
    .page-dock ~ main { padding-bottom: var(--dock-space); }
    .page-dock {
      flex-direction: row;
      left: 50%;
      top: auto;
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      transform: translateX(-50%);
      width: min(94%, 460px);
      padding: 5px;
      gap: 2px;
      background: #06101bf2;
    }
    .page-dock a {
      flex: 1;
      flex-direction: column;
      height: 54px;
      gap: 4px;
      font-size: clamp(10px, 2.7vw, 12px);
    }
    .page-dock ~ main .intro { min-height: calc(100svh - var(--dock-space)); }
  }
  @media (max-width: 480px) {
    .masthead .talk { gap: 5px; padding: 8px 10px; font-size: 12px; }
    .page-dock ~ main .intro-copy { padding-top: 22px; }
    .page-dock ~ main .chip-stage { height: min(86vw, 39svh); min-height: 268px; }
  }
`

export default function SideNav() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 250, damping: 36 })

  return (
    <>
      <Background />
      <CustomCursor />
      <style>{navigationStyles}</style>
      <header className="masthead">
        <div className="content-wrap bar">
          <Link to="/" className="portfolio-name">
            Matheesha <span>Nadiranga</span>
          </Link>
          <Link to="/contact" className="talk">
            Let’s talk <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <motion.div className="reading-progress" style={{ scaleX }} />
      </header>
      <nav className="page-dock" aria-label="Main">
        {links.map(({ label, path, icon: Icon }) => (
          <NavLink key={path} to={path} end>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    className="dock-highlight"
                    layoutId="active-page"
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                  />
                )}
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <span className="dock-label">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
