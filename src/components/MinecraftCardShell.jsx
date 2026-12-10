import { useEffect, useId, useRef, useState } from 'react'
import './mcProfileCard.css'

const STEP = 10

function createRng(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function createInitialTail({ cols, maxRows, maxHeight, baseDepth }) {
  const seed = (Math.floor(Math.random() * 1000000000) ^ Date.now()) >>> 0
  const rng = createRng(seed)
  const colHeights = new Array(cols).fill(0)
  const colTargets = new Array(cols).fill(0)
  const fallingBlocks = []

  let c = 0
  let prevH = baseDepth
  while (c < cols) {
    const clusterW = 1 + Math.floor(rng() * 3)
    const target = 2 + Math.floor(rng() * (maxHeight - 2))
    const h = Math.max(1, Math.min(maxHeight, Math.round(target * 0.72 + prevH * 0.28)))
    for (let k = 0; k < clusterW && c + k < cols; k++) {
      const jitter = k > 0 && rng() > 0.55 ? (rng() > 0.5 ? 1 : -1) : 0
      const val = Math.max(1, Math.min(maxHeight, h + jitter))
      colHeights[c + k] = val
      colTargets[c + k] = val
    }
    prevH = h
    c += clusterW
  }

  for (let col = 0; col < cols; col++) {
    if (colHeights[col] >= 4 && colHeights[col] < maxHeight && rng() > 0.8) {
      fallingBlocks.push({
        col,
        row: colHeights[col] + (rng() > 0.45 ? 1 : 2),
        life: 2 + Math.floor(rng() * 3),
      })
    }
  }

  return { colHeights, colTargets, fallingBlocks, maxRows }
}

function stepTailAnimation(prev, { cols, maxRows, maxHeight }) {
  const colHeights = [...prev.colHeights]
  const colTargets = [...prev.colTargets]

  const retargetCount = 2 + Math.floor(Math.random() * 3)
  for (let t = 0; t < retargetCount; t++) {
    const start = Math.floor(Math.random() * cols)
    const w = 1 + Math.floor(Math.random() * 3)
    const nextDepth = 2 + Math.floor(Math.random() * (maxHeight - 2))
    for (let k = 0; k < w && start + k < cols; k++) {
      const jitter = k > 0 && Math.random() > 0.6 ? (Math.random() > 0.5 ? 1 : -1) : 0
      colTargets[start + k] = Math.max(1, Math.min(maxHeight, nextDepth + jitter))
    }
  }

  const spawned = []
  const maxDrops = cols >= 50 ? 12 : 10
  for (let col = 0; col < cols; col++) {
    if (colHeights[col] < colTargets[col] && Math.random() > 0.35) {
      colHeights[col] += 1
    } else if (colHeights[col] > colTargets[col] && Math.random() > 0.35) {
      colHeights[col] -= 1
      if (Math.random() > 0.72 && prev.fallingBlocks.length + spawned.length < maxDrops) {
        spawned.push({
          col,
          row: colHeights[col] + 2,
          life: 3 + Math.floor(Math.random() * 2),
        })
      }
    }
  }

  const nextBlocks = []
  for (const block of [...prev.fallingBlocks, ...spawned]) {
    const row = block.row + 1
    const life = block.life - 1
    if (life > 0 && row < maxRows) {
      nextBlocks.push({ col: block.col, row, life })
    }
  }

  const minDrops = cols >= 50 ? 7 : 6
  if (nextBlocks.length < minDrops && Math.random() > 0.4) {
    const spawnCol = Math.floor(Math.random() * cols)
    if (colHeights[spawnCol] >= 3 && colHeights[spawnCol] < maxHeight) {
      nextBlocks.push({
        col: spawnCol,
        row: colHeights[spawnCol] + 1,
        life: 3 + Math.floor(Math.random() * 2),
      })
    }
  }

  return { colHeights, colTargets, fallingBlocks: nextBlocks, maxRows }
}

function StonePattern({ id }) {
  return (
    <defs>
      <pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="#eaeaea" />
        <rect x="3" y="3" width="6" height="3" fill="#e2e2e2" />
        <rect x="15" y="6" width="3" height="3" fill="#f2f2f2" />
        <rect x="6" y="12" width="3" height="6" fill="#e4e4e4" />
        <rect x="18" y="15" width="6" height="3" fill="#e1e1e1" />
        <rect x="0" y="21" width="6" height="3" fill="#f1f1f1" />
      </pattern>
    </defs>
  )
}

export default function MinecraftCardShell({
  cols = 38,
  maxRows = 17,
  maxHeight = 13,
  baseDepth = 8,
  className = '',
  ariaLabel,
  children,
}) {
  const shellRef = useRef(null)
  const rawId = useId().replace(/:/g, '')
  const capPatternId = `mcStoneCap-${rawId}`
  const tailPatternId = `mcStoneTail-${rawId}`

  const viewWidth = cols * STEP
  const tailViewHeight = maxRows * STEP

  const [tail, setTail] = useState(() =>
    createInitialTail({ cols, maxRows, maxHeight, baseDepth })
  )

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const el = shellRef.current
    if (!el) return undefined

    let isVisible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting)
      },
      { rootMargin: '150px' }
    )
    observer.observe(el)

    const timer = window.setInterval(() => {
      if (isVisible && !document.hidden) {
        setTail((prev) => stepTailAnimation(prev, { cols, maxRows, maxHeight }))
      }
    }, 240)

    return () => {
      observer.disconnect()
      window.clearInterval(timer)
    }
  }, [cols, maxRows, maxHeight])

  return (
    <div ref={shellRef} className={`mc-card-shell ${className}`.trim()} aria-label={ariaLabel}>
      <svg
        className="mc-cap-svg"
        viewBox={`0 0 ${viewWidth} 24`}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <StonePattern id={capPatternId} />
        <rect x="16" y="0" width={viewWidth - 32} height="8" fill={`url(#${capPatternId})`} />
        <rect x="8" y="8" width={viewWidth - 16} height="8" fill={`url(#${capPatternId})`} />
        <rect x="0" y="16" width={viewWidth} height="8" fill={`url(#${capPatternId})`} />
        {/* Top pixel bevel highlights */}
        <rect x="16" y="0" width={viewWidth - 32} height="2" fill="#f8f8f8" />
        <rect x="8" y="8" width="8" height="2" fill="#f8f8f8" />
        <rect x="0" y="16" width="8" height="2" fill="#f8f8f8" />
        <rect x={viewWidth - 16} y="8" width="8" height="2" fill="#d0d0d0" />
        <rect x={viewWidth - 8} y="16" width="8" height="2" fill="#d0d0d0" />
      </svg>

      <article className="mc-card">{children}</article>

      <svg
        className="mc-tail-svg"
        viewBox={`0 0 ${viewWidth} ${tailViewHeight}`}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <StonePattern id={tailPatternId} />
        {tail.colHeights.map((h, col) => (
          <rect
            key={`col-${col}`}
            x={col * STEP}
            y={0}
            width={STEP}
            height={h * STEP}
            fill={`url(#${tailPatternId})`}
          />
        ))}
        {tail.fallingBlocks.map((b, i) =>
          b.row >= tail.colHeights[b.col] + 1 && b.row < maxRows ? (
            <rect
              key={`drop-${i}`}
              x={b.col * STEP}
              y={b.row * STEP}
              width={STEP}
              height={STEP}
              fill={`url(#${tailPatternId})`}
            />
          ) : null
        )}
      </svg>
    </div>
  )
}
