import { useRef, useState, useEffect } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { getPreloaderLogoMetrics } from './intro/introConstants'
import { HeroVoxelScene } from './hero/HeroVoxelCanvas'

const LETTER_SPACING_EM = (71 / 12 - 6.03) / 7

function computeHeroTitleLayout() {
  if (typeof window === 'undefined') {
    return {
      fontSize: 120,
      topPx: 387,
    }
  }
  const cssW = Math.floor(window.innerWidth)
  const cssH = Math.floor(window.innerHeight)
  const dpr = window.devicePixelRatio || 1
  const metrics = getPreloaderLogoMetrics(cssW, cssH, dpr)
  const fontSize = (12 * metrics.logoP) / dpr
  const topPx = metrics.inkTopCss - 0.025 * fontSize

  return { fontSize, topPx }
}

export default function Hero() {
  const containerRef = useRef(null)
  const voxelCanvasRef = useRef(null)
  const imgRef = useRef(null)
  const nameRef = useRef(null)
  const nameOutlineRef = useRef(null)
  const [titleLayout, setTitleLayout] = useState(computeHeroTitleLayout)

  useEffect(() => {
    const onResize = () => setTitleLayout(computeHeroTitleLayout())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const canvas = voxelCanvasRef.current
    if (!canvas) return undefined

    const scene = new HeroVoxelScene(canvas)
    scene.start()
    return () => scene.destroy()
  }, [])

  useGSAP(() => {
    // Initial page load reveal sequence
    const tl = gsap.timeline({ defaults: { ease: 'power4.out', duration: 1.2 } })

    gsap.set(imgRef.current, { opacity: 0, y: 70 })
    gsap.set('.hero-top-el', { opacity: 0, y: -20 })
    gsap.set('.hero-bottom-left', { opacity: 0, x: -30 })
    gsap.set('.hero-bottom-right', { opacity: 0, x: 30 })
    gsap.set([nameRef.current, nameOutlineRef.current], { opacity: 0, scale: 0.95 })

    tl.to(imgRef.current, {
      opacity: 1,
      y: 0,
      duration: 1.5,
    })
    .to([nameRef.current, nameOutlineRef.current], {
      opacity: 1,
      scale: 1,
      stagger: 0.04,
      duration: 1.3,
    }, '-=1.1')
    .to('.hero-top-el', {
      opacity: 1,
      y: 0,
      stagger: 0.05,
      duration: 0.9,
    }, '-=0.9')
    .to(['.hero-bottom-left', '.hero-bottom-right'], {
      opacity: 1,
      x: 0,
      stagger: 0.08,
      duration: 1.1,
    }, '-=0.8')

    // Scale portrait image on scroll, pivoting from the bottom center so it remains anchored to the divider
    gsap.to('.hero-char-img', {
      scale: 1.15,
      transformOrigin: 'bottom center',
      ease: 'none',
      scrollTrigger: {
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      }
    })
  }, { scope: containerRef })

  return (
    <section 
      id="hero" 
      ref={containerRef} 
      className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-[#e6e6e6] select-none text-black"
    >
      {/* 60/40 Split Background */}
      {/* Top 60dvh: Light Grey */}
      <div className="absolute top-0 left-0 right-0 h-[60dvh] bg-[#e6e6e6] z-0" />
      {/* Flat-3D Isometric Minecraft Diorama Canvas */}
      <canvas
        ref={voxelCanvasRef}
        className="hero-top-el absolute top-0 left-0 right-0 w-full h-[60dvh] z-[5] pointer-events-none"
        aria-hidden="true"
      />
      {/* Bottom 40dvh: Solid Black */}
      <div className="absolute bottom-0 left-0 right-0 h-[40dvh] bg-black z-0 border-t border-black/5" />

      {/* Top Header Row */}
      <div className="relative w-full px-6 md:px-12 py-8 flex justify-center items-start z-40">
        {/* Top Middle: Minimal Brand Accent */}
        <div className="hero-top-el text-black font-mono text-[10px] md:text-[11px] font-black uppercase tracking-[0.3em] flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 bg-black rotate-45" />
          <span>Dharshan Balaji</span>
        </div>
      </div>

      {/* Underlaid Title Text (z-10: Behind portrait) */}
      <div
        className="absolute inset-x-0 flex justify-center pointer-events-none z-10 select-none"
        style={{ top: `${titleLayout.topPx}px` }}
      >
        <h1
          ref={nameRef}
          className="text-center font-minecraft font-normal leading-none text-black uppercase select-none whitespace-nowrap"
          style={{
            fontSize: `${titleLayout.fontSize}px`,
            letterSpacing: `${LETTER_SPACING_EM}em`,
            paddingRight: `${-LETTER_SPACING_EM}em`,
            fontSynthesis: 'none',
            transformOrigin: 'center 40%',
          }}
        >
          Dharshan
        </h1>
      </div>

      {/* Centered Portrait Image (z-20: Layers in middle) */}
      <div 
        ref={imgRef}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] md:max-w-[480px] xl:max-w-[530px] h-[75dvh] md:h-[85dvh] z-20 pointer-events-none flex items-end justify-center overflow-visible"
      >
        <img 
          src="/hero-portrait.png" 
          alt="Dharshan Balaji"
          className="hero-char-img h-[90%] object-contain object-bottom filter drop-shadow-[0_25px_50px_rgba(0,0,0,0.15)]"
        />
      </div>

      {/* Overlaid Outline Title Text (z-30: Layers in front for 3D depth) */}
      <div
        className="absolute inset-x-0 flex justify-center pointer-events-none z-30 select-none"
        style={{ top: `${titleLayout.topPx}px` }}
      >
        <h1
          ref={nameOutlineRef}
          className="text-center font-minecraft font-normal leading-none uppercase select-none whitespace-nowrap"
          style={{
            fontSize: `${titleLayout.fontSize}px`,
            letterSpacing: `${LETTER_SPACING_EM}em`,
            paddingRight: `${-LETTER_SPACING_EM}em`,
            fontSynthesis: 'none',
            transformOrigin: 'center 40%',
            WebkitTextStroke: '1.2px rgba(255,255,255,0.7)',
            color: 'transparent',
            textFillColor: 'transparent',
          }}
        >
          Dharshan
        </h1>
      </div>

      {/* Bottom Content Area (Overlaying Black Section) */}
      <div className="relative w-full px-6 md:px-12 pb-10 md:pb-16 flex flex-col md:flex-row justify-between items-end gap-6 md:gap-0 z-40">
        
        {/* Bottom Left: Bio Details */}
        <div className="hero-bottom-left flex flex-col gap-6 text-left max-w-sm md:max-w-md">
          {/* Accent Dots */}
          <div className="flex gap-1.5">
            <span className="w-1.5 h-1.5 bg-white/40 rotate-45" />
            <span className="w-1.5 h-1.5 bg-white/40 rotate-45" />
            <span className="w-1.5 h-1.5 bg-white/40 rotate-45" />
          </div>

          <div className="font-satoshi font-bold leading-relaxed text-white/80">
            {/* English description */}
            <p className="text-xs md:text-sm">
              Architecting autonomous agent loops, cloud infrastructure suites, and low-level security engines. Focus on speed, scalability, and robust system designs.
            </p>
          </div>
        </div>

        {/* Bottom Right: Developer Name Title */}
        <div className="hero-bottom-right flex flex-col items-start md:items-end text-left md:text-right text-white">
          <h2 className="text-2xl sm:text-4xl md:text-[46px] font-satoshi font-black leading-[0.9] tracking-tighter uppercase">
            Dharshan Balaji
          </h2>
        </div>

      </div>

    </section>
  )
}
