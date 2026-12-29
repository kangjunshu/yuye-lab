import { lazy, Suspense, useEffect } from 'react'
import Lenis from 'lenis'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { HomePage } from './pages/HomePage'
import { LabProvider, useLab } from './state/labStore'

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

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
    let raf = 0
    const loop = (time: number) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [])

  const path = route.split('?')[0]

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
    <>
      <div className="swiss-grid-overlay" aria-hidden="true">
        <div className="swiss-grid-overlay-inner">
          {Array.from({ length: 12 }, (_, i) => <i key={i} />)}
        </div>
      </div>

      <Header />

      <main className="lab-main">
        <Suspense
          fallback={
            <div style={{ padding: '120px 0', textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
              载入实验中…
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </main>

      <Footer />

      {toast && (
        <div className="lab-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <LabProvider>
      <LabRouter />
    </LabProvider>
  )
}
