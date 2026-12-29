import { Component, lazy, Suspense, type ReactNode } from 'react'
import { useLab } from '../state/labStore'

// Code-split every official React Bits WebGL2 / Canvas background into its own chunk
const Aurora = lazy(() => import('./reactbits/backgrounds/Aurora/Aurora'))
const Iridescence = lazy(() => import('./reactbits/backgrounds/Iridescence/Iridescence'))
const DotGrid = lazy(() => import('./reactbits/backgrounds/DotGrid/DotGrid'))
const Dither = lazy(() => import('./reactbits/backgrounds/Dither/Dither'))
const LightPillar = lazy(() => import('./reactbits/backgrounds/LightPillar/LightPillar'))
const Silk = lazy(() => import('./reactbits/backgrounds/Silk/Silk'))
const LightRays = lazy(() => import('./reactbits/backgrounds/LightRays/LightRays'))
const SoftAurora = lazy(() => import('./reactbits/backgrounds/SoftAurora/SoftAurora'))
const SideRays = lazy(() => import('./reactbits/backgrounds/SideRays/SideRays'))
const MagicRings = lazy(() => import('./reactbits/backgrounds/MagicRings/MagicRings'))
const Threads = lazy(() => import('./reactbits/backgrounds/Threads/Threads'))
const RippleGrid = lazy(() => import('./reactbits/backgrounds/RippleGrid/RippleGrid'))
const Prism = lazy(() => import('./reactbits/backgrounds/Prism/Prism'))
const Galaxy = lazy(() => import('./reactbits/backgrounds/Galaxy/Galaxy'))
const Plasma = lazy(() => import('./reactbits/backgrounds/Plasma/Plasma'))
const DarkVeil = lazy(() => import('./reactbits/backgrounds/DarkVeil/DarkVeil'))
const Topography = lazy(() => import('./reactbits/backgrounds/Topography/Topography'))

function hexToUnitRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0')
  const n = parseInt(full.slice(0, 6), 16)
  if (Number.isNaN(n)) return [0.22, 0.58, 0.96]
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

class ShaderBoundary extends Component<{ resetKey: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false })
    }
  }
  render() {
    if (this.state.failed) {
      return <div className="rb-fallback" />
    }
    return this.props.children
  }
}

export function resolveBackdropKey(routePath: string): string {
  if (routePath === '/chromat') return 'chromat'
  if (routePath === '/kerning') return 'kerning'
  if (routePath === '/darkroom') return 'darkroom'
  if (routePath === '/hours') return 'hours'
  if (routePath === '/preface') return 'preface'
  if (routePath === '/frames') return 'frames'
  if (routePath === '/ambient') return 'ambient'
  if (routePath === '/credits') return 'credits'
  if (routePath === '/soundform') return 'soundform'
  if (routePath === '/wind') return 'wind'
  if (routePath === '/pattern') return 'pattern'
  if (routePath === '/format') return 'format'
  if (routePath === '/weather') return 'weather'
  if (routePath === '/emotion') return 'emotion'
  if (routePath === '/lost' || routePath.startsWith('/lost/')) return 'lost'
  if (routePath === '/manual') return 'manual'
  return 'home'
}

export function ExperimentBackdrop({ routePath }: { routePath: string }) {
  const { mode, activePalette } = useLab()
  const isLight = mode === 'light'
  const key = resolveBackdropKey(routePath)

  const renderShader = () => {
    switch (key) {
      case 'home':
        return (
          <Aurora
            colorStops={['#143E8A', '#1F95F2', '#7C3AED']}
            blend={0.62}
            amplitude={1.35}
            height={1.35}
            speed={0.72}
            glow={1.45}
            brightness={isLight ? 0.92 : 1.38}
            lightMode={isLight}
            mouseInteraction
            opacity={isLight ? 0.48 : 1}
          />
        )

      case 'chromat': {
        const rgb = hexToUnitRgb(activePalette.colors[2] || '#244A6E')
        const boosted: [number, number, number] = [
          Math.min(1, rgb[0] * 1.15 + 0.08),
          Math.min(1, rgb[1] * 1.15 + 0.1),
          Math.min(1, rgb[2] * 1.2 + 0.16),
        ]
        return (
          <Iridescence
            color={boosted}
            speed={0.55}
            amplitude={0.14}
            scale={1.05}
            brightness={isLight ? 0.9 : 0.72}
            contrast={1.15}
            saturation={1.05}
            mouseReact
            clickSwirl
            opacity={isLight ? 0.34 : 0.85}
          />
        )
      }

      case 'kerning':
        return (
          <DotGrid
            dotSize={3.5}
            gap={30}
            baseColor={isLight ? '#8FA2BA' : '#243045'}
            activeColor="#4FB6FF"
            proximity={170}
            strength={1.05}
            shockRadius={220}
            shockStrength={4.5}
            glow={0.55}
            opacity={isLight ? 0.55 : 0.92}
            mouseInteraction
            clickShock
          />
        )

      case 'darkroom':
        return (
          <Dither
            waveSpeed={0.04}
            waveFrequency={2.6}
            waveAmplitude={0.32}
            waveColor={isLight ? '#38648C' : '#C98A5B'}
            backgroundColor={isLight ? '#F4F6FA' : '#050609'}
            colorNum={4}
            pixelSize={3}
            ditherMode="bayer"
            enableMouseInteraction
            mouseEffect="ripple"
            mouseRadius={0.28}
            clickRipple
          />
        )

      case 'hours':
        return (
          <LightPillar
            topColor="#5CC0FF"
            bottomColor="#2E3699"
            intensity={isLight ? 0.55 : 0.92}
            rotationSpeed={0.32}
            glowAmount={0.0045}
            pillarWidth={3.1}
            pillarHeight={0.42}
            noiseIntensity={0.35}
            interactive
            clickPulse
            lightMode={isLight}
            quality="medium"
          />
        )

      case 'preface':
        return (
          <Silk
            speed={2.8}
            scale={1.15}
            color={isLight ? '#C7D3E3' : '#26344B'}
            sheenColor={isLight ? '#5FA8E8' : '#E0846C'}
            noiseIntensity={1.1}
            rotation={0.18}
            depth={0.9}
            glow={0.55}
            mouseInteraction
            clickRipple
            lightMode={isLight}
          />
        )

      case 'frames':
        return (
          <LightRays
            raysOrigin="top-center"
            raysColor={isLight ? '#2596F3' : '#63D6AD'}
            raysSpeed={0.75}
            lightSpread={0.85}
            rayLength={1.65}
            rayDensity={1.2}
            glow={0.75}
            haze={0.4}
            intensity={isLight ? 0.45 : 0.92}
            fadeDistance={1.05}
            followMouse
            mouseInfluence={0.22}
            clickPulse
            lightMode={isLight}
            opacity={isLight ? 0.45 : 0.9}
          />
        )

      case 'ambient':
        return (
          <SoftAurora
            speed={0.52}
            scale={1.08}
            brightness={isLight ? 0.78 : 1.28}
            color1="#0D4F63"
            color2="#54E3C2"
            bandHeight={0.58}
            bandSpread={1.2}
            enableMouseInteraction
            mouseInfluence={0.28}
            clickPulse
            lightMode={isLight}
            opacity={isLight ? 0.42 : 0.96}
          />
        )

      case 'credits':
        return (
          <SideRays
            rayColor1="#4A7DFF"
            rayColor2="#B8D4FF"
            origin="top-right"
            speed={0.7}
            intensity={isLight ? 0.65 : 1.05}
            spread={1.15}
            glow={0.9}
            saturation={0.92}
            dust={0.08}
            followMouse
            mouseInfluence={0.3}
            lightMode={isLight}
            opacity={isLight ? 0.36 : 0.85}
          />
        )

      case 'soundform':
        return (
          <MagicRings
            color="#38A5FF"
            colorTwo="#72E5FF"
            ringCount={7}
            motion="pulse"
            speed={0.68}
            lineThickness={1.8}
            glow={0.85}
            baseRadius={0.26}
            radiusStep={0.085}
            dispersion={0.32}
            followMouse
            mouseInfluence={0.22}
            clickBurst
            theme={isLight ? 'light' : 'dark'}
            opacity={isLight ? 0.48 : 0.88}
          />
        )

      case 'wind':
        return (
          <Threads
            color="#38A5FF"
            accentColor="#8BE0FF"
            amplitude={1.25}
            distance={0.28}
            lineCount={38}
            speed={0.78}
            brightness={isLight ? 0.72 : 1.05}
            enableMouseInteraction
            opacity={isLight ? 0.48 : 0.9}
          />
        )

      case 'pattern':
        return (
          <RippleGrid
            color={isLight ? '#D94B43' : '#F06A5E'}
            variant="lines"
            cellSize={54}
            lineWidth={1.15}
            glow={0.55}
            rippleStrength={0.75}
            autoRipple="center"
            rippleInterval={3.2}
            tilt={0.35}
            mouseInteraction
            clickRipple
            lightMode={isLight}
            opacity={isLight ? 0.32 : 0.85}
          />
        )

      case 'format':
        return (
          <Prism
            animationType="rotate3d"
            height={3.6}
            baseWidth={5.2}
            scale={3.1}
            glow={0.95}
            saturation={1.1}
            timeScale={0.42}
            interactive
            hoverStrength={0.85}
            colors={['#1F95F2', '#F2B166', '#8C62FF']}
            lightMode={isLight}
          />
        )

      case 'weather':
        return (
          <Galaxy
            density={0.95}
            glowIntensity={0.42}
            saturation={0.5}
            hueShift={210}
            speed={0.62}
            starSpeed={0.38}
            mouseInteraction
            mouseRepulsion
            repulsionStrength={1.6}
            clickWarp
            transparent
            lightMode={isLight}
            opacity={isLight ? 0.34 : 0.95}
          />
        )

      case 'emotion':
        return (
          <Plasma
            color="#E85D54"
            speed={0.52}
            direction="pingpong"
            scale={1.1}
            twist={0.85}
            wave={0.95}
            softness={0.85}
            brightness={isLight ? 0.72 : 0.82}
            mouseInteractive
            lightMode={isLight}
            opacity={isLight ? 0.3 : 0.82}
          />
        )

      case 'lost':
        return (
          <DarkVeil
            color="#6E7CFF"
            speed={0.45}
            scale={1.15}
            flow={0.85}
            warp={0.75}
            brightness={isLight ? 0.85 : 0.95}
            sheen={0.55}
            glow={0.6}
            grain={0.04}
            mouseInteraction
            mouseStrength={0.65}
            lightMode={isLight}
            opacity={isLight ? 0.35 : 0.92}
          />
        )

      case 'manual':
      default:
        return (
          <Topography
            color={isLight ? '#2C72B8' : '#38A5FF'}
            lineCount={18}
            lineWidth={1.1}
            majorLines
            elevation={1.15}
            speed={0.42}
            glow={0.55}
            depthOfField={0.45}
            fog={0.65}
            mouseInteraction
            hoverEffect="lift"
            lightMode={isLight}
            opacity={isLight ? 0.36 : 0.86}
          />
        )
    }
  }

  return (
    <div className={`rb-backdrop is-${key}`} aria-hidden="true">
      <ShaderBoundary resetKey={key}>
        <Suspense fallback={<div className="rb-fallback" />}>
          <div key={key} className="rb-shader-slot">
            {renderShader()}
          </div>
        </Suspense>
      </ShaderBoundary>
      <div className="rb-scrim" />
    </div>
  )
}
