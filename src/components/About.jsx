import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import GithubProfileCard from './GithubProfileCard'

gsap.registerPlugin(ScrollTrigger)

export default function About() {
  const paragraphRef = useRef(null)

  useGSAP(() => {
    if (!paragraphRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    
    const words = paragraphRef.current.querySelectorAll('.scrub-word')
    if (!words.length) return
    
    gsap.fromTo(words, 
      { opacity: 0.65 },
      {
        opacity: 1,
        stagger: 0.04,
        ease: 'none',
        scrollTrigger: {
          trigger: paragraphRef.current,
          start: 'top 90%',
          end: 'top 50%',
          scrub: true,
        }
      }
    )
  }, { scope: paragraphRef })

  const bioText = "Based in Salem, Tamil Nadu, I am a Software Engineer passionate about building systems that scale and interfaces that inspire."
  const bioWords = bioText.split(' ')

  const stats = [
    { label: 'REPOSITORIES', value: '50+' },
    { label: 'CONTRIBUTIONS', value: '500+' },
    { label: 'ACTIVE PROJECTS', value: '12+' },
    { label: 'EXPERIENCE', value: '3Y+' },
  ]

  return (
    <section id="about" className="py-32 md:py-48 bg-transparent relative overflow-x-clip">
      {/* Background Atmosphere for this section */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(0,0,0,0.015),transparent_40%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-12 gap-6 md:gap-12 lg:gap-16 items-start">
          
          {/* Sticky Header Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-32 relative z-10">
            <div data-mc-piece="about">
              <h2
                className="text-[36px] sm:text-[48px] md:text-[62px] lg:text-[72px] font-minecraft font-normal leading-[1.05] tracking-[0.03em] uppercase text-primary mb-6"
                style={{ fontSynthesis: 'none' }}
              >
                THE <br />
                <span className="text-glow opacity-75">VISION</span>
              </h2>
              <div className="w-20 h-2 bg-[#141414] shadow-[2px_2px_0_#ffffff]" />
            </div>
          </div>

          {/* Content Column */}
          <div className="lg:col-span-8 space-y-12">
            <div className="grid md:grid-cols-2 gap-10 items-start">
              
              {/* Text, Philosophy & Stats */}
              <div className="space-y-8">
                <div data-mc-piece="about" className="space-y-6 text-base md:text-xl text-[#262626] leading-relaxed font-outfit font-medium">
                  {/* GSAP Word Reveal Paragraph */}
                  <p ref={paragraphRef} className="text-[#111111] select-none">
                    {bioWords.map((word, i) => (
                      <span key={i} className="scrub-word inline-block mr-1.5 transition-colors duration-300">
                        {word}
                      </span>
                    ))}
                  </p>
                  
                  <p className="text-lg text-[#303030] font-normal leading-relaxed">
                    My philosophy is simple: <span className="text-[#111111] font-bold">&quot;Why use garbage collection when you can manually manage memory and cry?&quot;</span>. 
                    I thrive on low-level optimization and high-level design.
                  </p>
                  
                  <div className="text-base font-normal text-[#262626] italic border-l-2 border-black/30 pl-4 py-1">
                    &quot;Brew coffee, write code, introduce bugs, google the error, fix bugs, repeat.&quot;
                  </div>
                </div>

                {/* Grid of Stats */}
                <div data-mc-piece="about" className="grid grid-cols-2 gap-6 pt-8 border-t border-black/15">
                  {stats.map((stat) => (
                    <div key={stat.label} className="group/stat">
                      <p className="text-2xl md:text-3xl font-[Pixelify_Sans,sans-serif] font-bold text-[#141414] mb-1 group-hover/stat:translate-x-1 transition-transform duration-300">
                        {stat.value}
                      </p>
                      <p className="text-[10px] text-[#3a3a3a] uppercase tracking-[0.12em] font-bold font-[Silkscreen,monospace]">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* GitHub Card Wrapper */}
              <div data-mc-piece="about" className="w-full">
                <GithubProfileCard username="dharshan-X" />
              </div>

            </div>
          </div>
        </div>

        {/* Subtle Tech Marquee */}
        <div data-mc-piece="about" className="w-full overflow-hidden py-8 border-y border-black/10 mt-20 relative">
          <div className="flex w-full overflow-hidden">
            <div className="animate-marquee whitespace-nowrap flex gap-16 text-xs font-[Silkscreen,monospace] font-bold tracking-[0.25em] uppercase text-[#3f3f3f]">
              <span>SYSTEM ARCHITECTURE</span>
              <span>•</span>
              <span>LOW-LEVEL OPTIMIZATION</span>
              <span>•</span>
              <span>HIGH-PERFORMANCE API DESIGN</span>
              <span>•</span>
              <span>DISTRIBUTED SYSTEMS</span>
              <span>•</span>
              <span>COMPUTER VISION</span>
              <span>•</span>
              <span>RUST &amp; GO DEVELOPMENT</span>
              <span>•</span>
              <span>ASYNCHRONOUS ENGINE DESIGN</span>
              <span>•</span>
              
              <span>SYSTEM ARCHITECTURE</span>
              <span>•</span>
              <span>LOW-LEVEL OPTIMIZATION</span>
              <span>•</span>
              <span>HIGH-PERFORMANCE API DESIGN</span>
              <span>•</span>
              <span>DISTRIBUTED SYSTEMS</span>
              <span>•</span>
              <span>COMPUTER VISION</span>
              <span>•</span>
              <span>RUST &amp; GO DEVELOPMENT</span>
              <span>•</span>
              <span>ASYNCHRONOUS ENGINE DESIGN</span>
              <span>•</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
