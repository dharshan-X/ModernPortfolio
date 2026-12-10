import { useState } from 'react'
import { Mail, Github, MessageSquare, Linkedin, ArrowRight, MousePointerClick } from 'lucide-react'
import TextReveal from './TextReveal'
import MagneticButton from './MagneticButton'
import MiniBrowser from './MiniBrowser'

export default function Contact() {
  const [activePlatform, setActivePlatform] = useState(null);

  const handleSocialClick = (e, platform) => {
    e.preventDefault();
    setActivePlatform(platform);
  };

  return (
    <section id="contact" className="section-padding bg-transparent relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div data-mc-piece="contact" className="mb-8 md:mb-12 text-center w-fit mx-auto">
          <TextReveal
            as="h2"
            className="text-[32px] sm:text-[46px] md:text-[72px] lg:text-[96px] font-minecraft font-normal leading-[1.02] tracking-[0.03em] mb-2 md:mb-4 uppercase text-[#141414]"
          >
            Let's build
          </TextReveal>
          <TextReveal
            as="h2"
            className="text-[32px] sm:text-[46px] md:text-[72px] lg:text-[96px] font-minecraft font-normal leading-[1.02] tracking-[0.03em] uppercase text-[#3f3f46]"
          >
            Together.
          </TextReveal>
        </div>

        <div className="flex flex-col items-center justify-center mb-16 md:mb-24">
          
          {/* Text & CTA */}
          <div className="flex flex-col justify-center text-center max-w-2xl mx-auto mb-16">
            <p data-mc-piece="contact" className="text-[#262626] text-base md:text-xl lg:text-[22px] leading-relaxed mb-10">
              Currently accepting new projects and collaborations. If you have an ambitious idea in 
              AI or Cloud-native engineering, I'd love to help you bring it to life.
            </p>

            <div data-mc-piece="contact" data-mc-tone="ink" className="inline-block mx-auto">
              <MagneticButton strength={0.3} className="inline-block">
                <a
                  href="mailto:dharshanbalaji83@gmail.com"
                  className="inline-flex items-center gap-4 md:gap-6 px-6 md:px-10 lg:px-12 py-3 md:py-4 lg:py-5 rounded-full bg-primary text-white text-base md:text-xl font-minecraft font-normal tracking-[0.04em] hover:scale-105 transition-transform group"
                >
                  SAY HELLO
                  <ArrowRight size={24} className="group-hover:translate-x-2 transition-transform" />
                </a>
              </MagneticButton>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex flex-col md:flex-row items-center justify-between pt-8 md:pt-12 border-t border-black/10 gap-8">
          
          {/* Social Icons & Popup */}
          <div data-mc-piece="contact" className="flex flex-col items-center md:items-start relative">
            
            {/* Dynamic Mini Browser Popup */}
            {activePlatform && (
              <div className="absolute bottom-full left-1/2 md:left-0 -translate-x-1/2 md:translate-x-0 mb-8 w-[calc(100vw-2rem)] sm:w-[320px] md:w-[360px] origin-bottom md:origin-bottom-left animate-in zoom-in-50 fade-in duration-300 z-50">
                <MiniBrowser url={`/social-embed.html?platform=${activePlatform}`} onClose={() => setActivePlatform(null)} />
              </div>
            )}

            <div className="flex justify-center md:justify-start gap-8">
              <a href="https://github.com/dharshan-X" onClick={(e) => handleSocialClick(e, "github")} className={`transition-all duration-300 hover:-translate-y-1 ${activePlatform === "github" ? "text-primary scale-110" : "text-[#2d2d2d] hover:text-primary"}`}><Github size={24} /></a>
              <a href="https://linkedin.com/in/dharshan-balaji-a72a67308" onClick={(e) => handleSocialClick(e, "linkedin")} className={`transition-all duration-300 hover:-translate-y-1 ${activePlatform === "linkedin" ? "text-primary scale-110" : "text-[#2d2d2d] hover:text-primary"}`}><Linkedin size={24} /></a>
              <a href="mailto:dharshanbalaji83@gmail.com" onClick={(e) => handleSocialClick(e, "mail")} className={`transition-all duration-300 hover:-translate-y-1 ${activePlatform === "mail" ? "text-primary scale-110" : "text-[#2d2d2d] hover:text-primary"}`}><Mail size={24} /></a>
            </div>
          </div>

          <div data-mc-piece="contact" className="flex flex-wrap justify-center md:justify-end gap-4 sm:gap-8 md:gap-12 text-[10px] text-[#3a3a3a] uppercase tracking-[0.3em] font-bold">
            <a href="#hero" className="hover:text-primary transition-colors">Back to top</a>
            <a href="#about" className="hover:text-primary transition-colors">Vision</a>
            <a href="#projects" className="hover:text-primary transition-colors">Artifacts</a>
            <span className="opacity-40">© 2026 Dharshan Balaji</span>
          </div>
        </div>
      </div>
    </section>
  )
}
