import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import MinecraftCardShell from './MinecraftCardShell'

gsap.registerPlugin(ScrollTrigger)

const experiences = [
  {
    year: '2026',
    company: 'Agent Ecosystem',
    role: 'Creator of ProjectYolo',
    period: 'Present',
    desc: 'Architecting ProjectYolo, an autonomous AI agent for desktop control and software engineering. Integrating real-time computer vision with LLM decision-making engines.',
    tags: ['Autonomous Agents', 'AI', 'Desktop Control']
  },
  {
    year: '2026',
    company: 'Cloud Innovations',
    role: 'Skylabs Founder',
    period: 'Major Release',
    desc: 'Launched Skylabs, a high-performance cloud infrastructure suite built with TypeScript. Optimized for ultra-fast deployment pipelines and scalable resource management.',
    tags: ['TypeScript', 'Cloud Infra', 'Architecture']
  },
  {
    year: '2025',
    company: 'AI Research Lab',
    role: 'Lead Developer',
    period: '1 Year',
    desc: 'Developed ActiveRAG, a specialized Retrieval-Augmented Generation model. Built NetGuard Pro, an enterprise-level network security dashboard for threat detection.',
    tags: ['Python', 'RAG', 'Cybersecurity']
  },
  {
    year: '2024',
    company: 'Core Systems',
    role: 'Software Engineer',
    period: '2 Years',
    desc: 'Mastered memory management and low-level systems engineering. Built a foundation of 50+ open-source repositories exploring Python, Rust, and systems architecture.',
    tags: ['Rust', 'Systems Engineering', 'Python']
  },
]

function MilestoneVisual({ index }) {
  if (index === 0) {
    // ProjectYolo monochrome desktop-control simulator
    return (
      <div className="w-full h-full bg-[#101012] relative overflow-hidden flex flex-col justify-between p-3 text-[10px] font-mono text-zinc-200 select-none">
        <div className="flex justify-between items-center border-b border-white/15 pb-1.5 shrink-0">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-white inline-block animate-pulse" />
            <span className="text-white font-bold tracking-wider">PROJECT_YOLO_AGENT</span>
          </div>
          <span className="text-zinc-400 text-[9px]">MODE: DESKTOP_CONTROL</span>
        </div>

        <div className="flex-1 my-2 border border-white/15 relative bg-white/[0.02] overflow-hidden flex flex-col justify-between p-2 gap-1.5">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:16px_16px]" />

          <div className="border border-white/20 bg-black/70 px-2 py-1 text-[8px] z-10 flex items-center justify-between gap-2">
            <span className="text-zinc-300 truncate">https://github.com/dharshan-X/projectyolo</span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="border border-white/70 bg-white/10 px-1.5 py-0.5 text-[7px] text-white font-bold">
                [BTN: STAR]
              </span>
              <span className="text-zinc-300 font-bold">200 OK</span>
            </div>
          </div>

          <div className="flex-1 relative flex items-center justify-between px-3 z-10">
            <div className="border border-dashed border-white/40 bg-white/[0.04] px-2 py-1 flex flex-col gap-0.5">
              <span className="text-[7px] text-white font-bold">GUI_NODE: IDE_WINDOW</span>
              <span className="text-[7px] text-zinc-400">BOUNDS: (80, 110, 480, 360)</span>
            </div>

            <svg className="w-24 h-10 shrink-0 pointer-events-none" viewBox="0 0 120 44">
              <path d="M 6 36 Q 55 32 104 14" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
              <rect x="100" y="10" width="8" height="8" fill="#ffffff" />
            </svg>

            <span className="bg-white text-black font-bold text-[8px] px-1.5 py-0.5 whitespace-nowrap">
              ACTION: CLICK()
            </span>
          </div>

          <div className="bg-black/80 border border-white/15 px-2 py-1.5 text-[7.5px] z-10 shrink-0 text-left space-y-0.5">
            <div className="flex items-center justify-between font-bold text-white border-b border-white/10 pb-0.5">
              <span>AGENT_REASONING_LOOP</span>
              <span className="bg-white/15 text-zinc-200 px-1">STEP 03</span>
            </div>
            <div className="text-zinc-300 truncate">
              <span className="text-zinc-500">THOUGHT:</span> Locate &quot;Star&quot; button on repository header.
            </div>
            <div className="text-white truncate">
              <span className="text-zinc-500">ACTION:</span> Mouse.moveTo(120, 40).click()
            </div>
          </div>
        </div>

        <div className="pt-1.5 border-t border-white/15 flex justify-between text-[8px] text-zinc-400 shrink-0">
          <span>SYS_ENGINE: VISION_LLM</span>
          <span>LATENCY: 85MS</span>
        </div>
      </div>
    );
  }

  if (index === 1) {
    // Skylabs monochrome shell interface
    return (
      <div className="w-full h-full bg-[#121214] p-3.5 flex flex-col font-mono text-zinc-300 relative select-none">
        <div className="flex justify-between items-center mb-2.5 border-b border-white/15 pb-1.5 shrink-0">
          <div className="flex gap-1.5 items-center">
            <div className="w-2 h-2 bg-white" />
            <div className="w-2 h-2 bg-zinc-400" />
            <div className="w-2 h-2 bg-zinc-600" />
            <span className="text-[9px] text-zinc-400 ml-2">skylabs-deploy.sh</span>
          </div>
          <span className="text-[8px] text-zinc-500">EDGE_CLI</span>
        </div>

        <div className="flex-1 space-y-1 text-[9px] text-left overflow-hidden">
          <div className="text-zinc-500">$ npm run deploy --release</div>
          <div className="text-white font-bold">&gt; skylabs-cli v1.4.2</div>
          <div className="flex items-center gap-1.5">
            <span className="text-white font-bold">[OK]</span>
            <span>Auth verified (Salem Node)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-white font-bold">[OK]</span>
            <span>Vite assets optimized (3.2MB)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-white font-bold">[OK]</span>
            <span>Server components pre-rendered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-white font-bold">[OK]</span>
            <span className="text-white font-bold">Successfully deployed to Edge</span>
          </div>
          <div className="pt-1 text-zinc-400">
            URL: <span className="underline text-white">https://skylabs.io</span>
          </div>
          <div className="text-zinc-400 flex items-center gap-1">
            <span>dharshan@skylabs:~$_</span>
            <span className="w-1.5 h-3 bg-white animate-[mcBlink_1s_infinite_steps(1)] inline-block" />
          </div>
        </div>
      </div>
    );
  }

  if (index === 2) {
    // ActiveRAG / NetGuard Pro monochrome node graph
    return (
      <div className="w-full h-full bg-[#101012] p-3 flex flex-col justify-between relative overflow-hidden select-none">
        <div className="flex justify-between items-center text-[9px] font-mono text-zinc-200 border-b border-white/15 pb-1.5">
          <span className="font-bold">ACTIVERAG ENGINE // RETRIEVAL MAP</span>
          <span className="text-white font-bold">SIM: 0.942</span>
        </div>

        <div className="flex-1 relative flex items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 260 120" preserveAspectRatio="xMidYMid meet">
            <path d="M 45 60 L 130 28" stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <path d="M 45 60 L 130 92" stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <path d="M 130 28 L 215 60" stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <path d="M 130 92 L 215 60" stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <path d="M 130 28 L 130 92" stroke="#ffffff" strokeWidth="1.5" opacity="0.7" />

            <rect width="4" height="4" x="-2" y="-2" fill="#ffffff">
              <animateMotion dur="4s" repeatCount="indefinite" path="M 45 60 L 130 28 L 215 60" />
            </rect>
            <rect width="4" height="4" x="-2" y="-2" fill="#d4d4d8">
              <animateMotion dur="3s" repeatCount="indefinite" path="M 130 92 L 130 28" />
            </rect>

            <rect x="27" y="48" width="36" height="24" fill="#18181b" stroke="#a1a1aa" strokeWidth="1.5" />
            <text x="45" y="63" textAnchor="middle" fill="#e4e4e7" fontSize="7" fontWeight="bold" fontFamily="monospace">Query</text>

            <rect x="110" y="16" width="40" height="24" fill="#18181b" stroke="#a1a1aa" strokeWidth="1.5" />
            <text x="130" y="31" textAnchor="middle" fill="#e4e4e7" fontSize="7" fontWeight="bold" fontFamily="monospace">Vector</text>

            <rect x="110" y="80" width="40" height="24" fill="#18181b" stroke="#a1a1aa" strokeWidth="1.5" />
            <text x="130" y="95" textAnchor="middle" fill="#e4e4e7" fontSize="7" fontWeight="bold" fontFamily="monospace">Doc DB</text>

            <rect x="193" y="46" width="44" height="28" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
            <text x="215" y="63" textAnchor="middle" fill="#101012" fontSize="7" fontWeight="bold" fontFamily="monospace">Context</text>
          </svg>
        </div>

        <div className="flex justify-between items-center text-[8px] font-mono text-zinc-400 pt-1.5 border-t border-white/15">
          <span>THREAT: SECURE</span>
          <span className="text-white">NETGUARD ACTIVE</span>
        </div>
      </div>
    );
  }

  // index === 3: Core Systems monochrome memory allocator
  return (
    <div className="w-full h-full bg-[#101012] p-3 flex flex-col justify-between font-mono text-zinc-300 relative select-none">
      <div className="flex justify-between items-center text-[9px] text-zinc-400 border-b border-white/15 pb-1.5 shrink-0">
        <span className="text-white font-bold">MEM_MAP // RUST_ALLOCATOR</span>
        <span>0x7FFEE3BF8</span>
      </div>

      <div className="flex-1 grid grid-cols-4 gap-2 text-[8px] text-center content-center py-1">
        {[
          { label: '0x0010', type: 'allocated', hex: 'FF A2' },
          { label: '0x0020', type: 'free', hex: '00 00' },
          { label: '0x0030', type: 'allocated', hex: '4E 9C' },
          { label: '0x0040', type: 'allocated', hex: '90 EE' },
          { label: '0x0050', type: 'leak_free', hex: 'A8 F1' },
          { label: '0x0060', type: 'free', hex: '00 00' },
          { label: '0x0070', type: 'allocated', hex: '7C 30' },
          { label: '0x0080', type: 'allocated', hex: '0A 5B' },
        ].map((block, i) => (
          <div
            key={i}
            className={`p-1.5 border ${
              block.type === 'allocated'
                ? 'bg-zinc-800/80 border-zinc-500 text-white'
                : block.type === 'free'
                  ? 'bg-black/40 border-zinc-800 text-zinc-600'
                  : 'bg-white text-black border-white'
            }`}
          >
            <div className="text-[6px] opacity-70 mb-0.5">{block.label}</div>
            <div className="font-bold text-[9px] tracking-tight">{block.hex}</div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center text-[8px] text-zinc-400 pt-1.5 border-t border-white/15 shrink-0">
        <span>HEAP: 2.4MB / 16MB</span>
        <span className="text-white font-bold">FRAG: 1.05%</span>
      </div>
    </div>
  );
}

export default function Experience() {
  const containerRef = useRef(null)
  const trackRef = useRef(null)

  useGSAP(() => {
    const track = trackRef.current
    const wrap = containerRef.current
    if (!track || !wrap) return

    // Create horizontal scroll logic for screens wider than 1024px
    let mm = gsap.matchMedia()

    mm.add("(min-width: 1024px)", () => {
      const distance = track.scrollWidth - window.innerWidth + (window.innerWidth * 0.1)
      
      gsap.to(track, {
        x: -distance,
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          start: 'top top',
          end: () => `+=${distance}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        }
      })
    })

    return () => mm.revert()
  }, { scope: containerRef })

  return (
    <section id="experience" ref={containerRef} className="bg-transparent relative lg:h-screen lg:overflow-hidden flex items-center py-20 lg:py-0 select-none">
      
      {/* Scroll track container */}
      <div
        ref={trackRef}
        className="max-w-7xl mx-auto px-6 w-full flex flex-col gap-12 lg:flex-row lg:gap-16 lg:px-[10vw] lg:max-w-none lg:w-max lg:h-full lg:items-center relative flex-nowrap"
      >
        
        {/* Slide 0: Section Intro Card */}
        <div data-mc-piece="experience" className="w-full lg:w-[400px] shrink-0 flex flex-col justify-center space-y-4 pr-0 lg:pr-12 border-b border-black/10 pb-8 lg:border-b-0 lg:pb-0 lg:border-r lg:border-black/10 lg:h-[60dvh]">
          <h2
            className="text-3xl sm:text-5xl md:text-6xl font-minecraft font-normal leading-[1.05] tracking-[0.03em] uppercase text-[#141414]"
            style={{ fontSynthesis: 'none' }}
          >
            MILESTONES
          </h2>
          <p className="text-[#2e2e2e] text-base leading-relaxed">
            A linear progression of systems, engines, and autonomous tools built over the years.
          </p>
          {/* Visual indicator for desktop users */}
          <div className="hidden lg:block pt-8 text-[10px] font-[Silkscreen,monospace] text-[#3a3a3a] uppercase tracking-widest animate-pulse">
            Scroll down to pan ➜
          </div>
        </div>

        {/* Milestone Slides */}
        {experiences.map((exp, i) => (
          <div key={i} data-mc-piece="experience" className="w-full lg:w-auto shrink-0">
          <MinecraftCardShell
            cols={60}
            maxRows={14}
            maxHeight={11}
            baseDepth={6}
            className="mc-card-shell--milestone lg:w-[600px] shrink-0"
            ariaLabel={`${exp.role} card`}
          >
            <div className="mc-image-block">
              <MilestoneVisual index={i} />
            </div>

            <div className="mc-status-bar">
              <div className="mc-status-row">
                <span className="mc-status-dot" aria-hidden="true" />
                <span className="mc-status-label">{exp.period}</span>
              </div>
              <div className="mc-year-slot">
                <span className="mc-year-index">{String(i + 1).padStart(2, '0')}</span>
                <span>{exp.year}</span>
              </div>
            </div>

            <h3 className="mc-title">{exp.role}</h3>
            <p className="mc-eyebrow">{exp.company}</p>
            <p className="mc-desc">{exp.desc}</p>

            <div className="mc-pixel-divider" aria-hidden="true" />

            <div className="mc-tags" role="list" aria-label="Milestone technologies">
              {exp.tags.map((tag) => (
                <span key={tag} className="mc-tag-chip" role="listitem">
                  {tag}
                </span>
              ))}
            </div>
          </MinecraftCardShell>
          </div>
        ))}
        
      </div>
    </section>
  )
}
