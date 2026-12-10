import { useState, useCallback, useRef } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Experience from './components/Experience'
import Skills from './components/Skills'
import Projects from './components/Projects'
import Contact from './components/Contact'
import CustomCursor from './components/CustomCursor'
import SmoothScroll from './components/SmoothScroll'
import LoadingScreen from './components/LoadingScreen'
import ScrollVelocitySkew from './components/ScrollVelocitySkew'
import VoxelBackgroundShader from './components/VoxelBackgroundShader'
import VoxelSectionTransitions from './components/VoxelSectionTransitions'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

function App() {
  const [loading, setLoading] = useState(true)
  const mainRef = useRef(null)
  const shaderEngineRef = useRef(null)

  const handleLoadingComplete = useCallback(() => setLoading(false), [])

  useGSAP(() => {
    if (loading) return

    // Recalculate ScrollTrigger positions once preloader settles and layout stabilizes
    ScrollTrigger.refresh()
  }, [loading], { scope: mainRef })

  return (
    <div className="relative min-h-screen bg-transparent selection:bg-primary selection:text-white" ref={mainRef}>
      <VoxelBackgroundShader paused={loading} engineRef={shaderEngineRef} />
      {loading && <LoadingScreen onComplete={handleLoadingComplete} />}
      
      <CustomCursor />
      
      <SmoothScroll locked={loading}>
        <div className="relative z-10">
          <Navbar />
          <VoxelSectionTransitions shaderEngineRef={shaderEngineRef} paused={loading} />
          <ScrollVelocitySkew>
            <main className="overflow-x-clip">
              <div data-mc-stage="hero">
                <Hero />
              </div>
              <div data-voxel-seam="hero-about" aria-hidden="true" className="h-[120vh] w-full pointer-events-none" />
              <div data-mc-stage="about">
                <About />
              </div>
              <div data-voxel-seam="about-experience" aria-hidden="true" className="h-[120vh] w-full pointer-events-none" />
              <div data-mc-stage="experience">
                <Experience />
              </div>
              <div data-voxel-seam="experience-skills" aria-hidden="true" className="h-[120vh] w-full pointer-events-none" />
              <div data-mc-stage="skills">
                <Skills />
              </div>
              <div data-voxel-seam="skills-projects" aria-hidden="true" className="h-[120vh] w-full pointer-events-none" />
              <div data-mc-stage="projects">
                <Projects />
              </div>
              <div data-voxel-seam="projects-contact" aria-hidden="true" className="h-[120vh] w-full pointer-events-none" />
              <div data-mc-stage="contact">
                <Contact />
              </div>
            </main>
          </ScrollVelocitySkew>
        </div>
      </SmoothScroll>
    </div>
  )
}

export default App
