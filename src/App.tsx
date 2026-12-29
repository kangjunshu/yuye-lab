import { lazy, Suspense, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ExperimentBackdrop } from './components/ExperimentBackdrop'
import ClickSpark from './components/reactbits/ui/ClickSpark/ClickSpark'
import { HomePage } from './pages/HomePage'
import { LabProvider, useLab } from './state/labStore'

gsap.registerPlugin(ScrollTrigger)

const ChromatLab = lazy(() => import('./labs/ChromatLab').then(m => ({ default: m.ChromatLab })))
const KerningLab = lazy(() => import('./labs/KerningLab').then(m => ({ default: m.KerningLab })))
const DarkroomLab = lazy(() => import('./labs/DarkroomLab').then(m => ({ default: m.DarkroomLab })))
const HoursLab = lazy(() => import('./labs/HoursLab').then(m => ({ default: m.HoursLab })))
const PrefaceLab = lazy(() => import('./labs/PrefaceLab').then(m => ({ default: m.PrefaceLab })))
const FramesLab = lazy(() => import('./labs/FramesLab').then(m => ({ default: m.FramesLab })))
const AmbientLab = lazy(() => import('./labs/AmbientLab').then(m => ({ default: m.AmbientLab })))
const CreditsLab = lazy(() => import('./labs/CreditsLab').then(m => ({ default: m.CreditsLab })))
const SoundformLab = lazy(() => import('./labs/SoundformLab').then(m => ({ default: m.SoundformLab })))
const WindLab = lazy(() => import('./labs/WindLab').then(m => ({ default: m.WindLab })))
const PatternLab = lazy(() => import('./labs/PatternLab').then(m => ({ default: m.PatternLab })))
const FormatLab = lazy(() => import('./labs/FormatLab').then(m => ({ default: m.FormatLab })))
const WeatherTextLab = lazy(() => import('./labs/WeatherTextLab').then(m => ({ default: m.WeatherTextLab })))
const EmotionPressLab = lazy(() => import('./labs/EmotionPressLab').then(m => ({ default: m.EmotionPressLab })))
const LostArchiveLab = lazy(() => import('./labs/LostArchiveLab').then(m => ({ default: m.LostArchiveLab })))
const ManualPage = lazy(() => import('./pages/ManualPage').then(m => ({ default: m.ManualPage })))

function LabRouter() {
  const { route, toast } = useLab()
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])

  const path = route.split('?')[0]

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const el = mainRef.current
    if (!el) return
    const tween = gsap.fromTo(
      el,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', clearProps: 'transform,opacity' }
    )
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 160)
    return () => {
      window.clearTimeout(t)
      tween.kill()
    }
  }, [path])

  const renderPage = () => {
    if (path === '/chromat') return <ChromatLab />
    if (path === '/kerning') return <KerningLab />
    if (path === '/darkroom') return <DarkroomLab />
    if (path === '/hours') return <HoursLab />
    if (path === '/preface') return <PrefaceLab />
    if (path === '/frames') return <FramesLab />
    if (path === '/ambient') return <AmbientLab />
    if (path === '/credits') return <CreditsLab />
    if (path === '/soundform') return <SoundformLab />
    if (path === '/wind') return <WindLab />
    if (path === '/pattern') return <PatternLab />
    if (path === '/format') return <FormatLab />
    if (path === '/weather') return <WeatherTextLab />
    if (path === '/emotion') return <EmotionPressLab />
    if (path === '/lost') return <LostArchiveLab />
    if (path.startsWith('/lost/')) {
      const code = decodeURIComponent(path.slice('/lost/'.length))
      return <LostArchiveLab itemCode={code} />
    }
    if (path === '/manual') return <ManualPage />
    return <HomePage />
  }

  return (
    <ClickSpark sparkColor="#5CC0FF" sparkSize={11} sparkRadius={18} sparkCount={8} duration={420}>
      <ExperimentBackdrop routePath={path} />

      <div className="lab-shell">
        <Header />

        <main ref={mainRef} className="lab-main">
          <Suspense
            fallback={
              <div style={{ padding: '160px 0', textAlign: 'center', fontSize: 16, color: 'var(--ink-muted)' }}>
                正在展开实验…
              </div>
            }
          >
            {renderPage()}
          </Suspense>
        </main>

        <Footer />
      </div>

      {toast && (
        <div className="lab-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </ClickSpark>
  )
}

export default function App() {
  return (
    <LabProvider>
      <LabRouter />
    </LabProvider>
  )
}
