import {
  FACE_MAP,
  GLYPHS,
  LOGO_SEQ,
  GLYPH_W,
  GLYPH_H,
  KERNING,
  LOGO_COLS,
  LOGO_ROWS,
  CREEPER_BODY,
  CREEPER_CUTOUT,
  CREEPER_TOP_BEVEL,
  CREEPER_BOT_BEVEL,
  SMOKE_FRAMES,
  DUST_COLORS,
  DEPTH_COLORS,
  SUBDIV,
  GRID,
  FUSE_DURATION,
  FUSE_NORM,
  STRETCH_STAGGER,
  STRETCH_DUR,
  RIFT_GROW_MS,
  RIFT_OPEN_MS,
  clamp,
  hashCell,
  getLogoDitherColor,
  getPreloaderLogoMetrics,
} from './introConstants'

export class IntroDirector {
  constructor(canvas, onComplete) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: true })
    this.onComplete = onComplete

    this.dpr = window.devicePixelRatio || 1
    this.bufW = 0
    this.bufH = 0
    this.floorY = 0
    this.cellPx = 8
    this.facePx = 320
    this.ox = 0
    this.oy = 0
    this.snapStep = 4

    this.logoP = 6
    this.logoStartX = 0
    this.logoStartY = 0
    this.logoCells = []
    this.letterGroups = []
    this.letterDustFired = []

    this.bgPatternCanvas = null
    this.bgPattern = null

    this.state = 'creeper_swarm'
    this.stateStart = performance.now()
    this.lastTime = this.stateStart
    this.rafId = null

    this.particles = []
    this.microShards = []
    this.smokePuffs = []
    this.dustPops = []

    this.riftSnapshot = null
    this.riftBandH = 8
    this.riftBands = []
    this.riftSparks = []

    this.shakeStart = -9999
    this.shakeStepIdx = -1
    this.shakeX = 0
    this.shakeY = 0

    this.handleResize = this.handleResize.bind(this)
    this.animate = this.animate.bind(this)
  }

  start() {
    window.addEventListener('resize', this.handleResize)
    this.startIntro()
  }

  destroy() {
    cancelAnimationFrame(this.rafId)
    window.removeEventListener('resize', this.handleResize)
    document.body.classList.remove('intro-locked')
  }

  handleResize() {
    if (this.state !== 'done') {
      this.startIntro()
    }
  }

  startIntro() {
    cancelAnimationFrame(this.rafId)
    document.body.classList.add('intro-locked')
    this.canvas.classList.remove('done')
    window.scrollTo(0, 0)

    this.resize()
    this.state = 'creeper_swarm'
    this.stateStart = performance.now()
    this.lastTime = this.stateStart
    this.microShards = []
    this.smokePuffs = []
    this.dustPops = []
    this.riftSnapshot = null
    this.riftBands = []
    this.riftSparks = []
    this.shakeStart = -9999

    this.initParticles()
    this.rafId = requestAnimationFrame(this.animate)
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1
    const cssW = Math.floor(window.innerWidth)
    const cssH = Math.floor(window.innerHeight)

    this.canvas.style.width = `${cssW}px`
    this.canvas.style.height = `${cssH}px`
    this.bufW = Math.round(cssW * this.dpr)
    this.bufH = Math.round(cssH * this.dpr)
    this.canvas.width = this.bufW
    this.canvas.height = this.bufH

    this.ctx.setTransform(1, 0, 0, 1, 0, 0)
    this.ctx.imageSmoothingEnabled = false

    const targetCssFace = clamp(Math.min(cssW, cssH) * 0.48, 200, 340)
    this.cellPx = Math.max(4, Math.round((targetCssFace * this.dpr) / GRID))
    this.facePx = this.cellPx * GRID
    this.ox = Math.round((this.bufW - this.facePx) / 2)
    this.oy = Math.round((this.bufH - this.facePx) / 2)
    this.snapStep = Math.max(2, Math.floor(this.cellPx / 2))
    this.floorY = this.bufH - Math.round(10 * this.dpr)

    this.buildStoneBackground()
    this.buildLogoCells()
  }

  animate(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05)
    this.lastTime = now
    const elapsed = now - this.stateStart

    if (this.state === 'dimension_rift') {
      this.drawDimensionRift(now, dt, elapsed)
      if (this.state !== 'done') {
        this.rafId = requestAnimationFrame(this.animate)
      }
      return
    }

    this.updateShake(now)

    this.ctx.save()
    this.ctx.translate(this.shakeX | 0, this.shakeY | 0)
    this.drawBackground()

    if (this.state === 'creeper_swarm') {
      this.stepCreeperSwarm(now, elapsed)
    } else if (this.state === 'creeper_hold') {
      this.drawScaledCreeper(1, 1, false)
      if (elapsed >= 650) {
        this.triggerFuse(now)
      }
    } else if (this.state === 'fuse') {
      this.stepFuse(now, elapsed)
    } else if (this.state === 'blast') {
      this.stepBlast(now, dt, elapsed)
    } else if (this.state === 'text_build') {
      this.stepTextBuild(now, dt, elapsed)
    } else if (this.state === 'text_stretch') {
      this.stepTextStretch(now, dt, elapsed)
    } else if (this.state === 'text_hold') {
      for (let li = 0; li < LOGO_SEQ.length; li++) {
        this.drawLetter3D(li, 1.0, 3, true)
      }
      this.drawSmokeAndDust(now, dt)

      if (elapsed >= 550) {
        this.ctx.restore()
        this.triggerDimensionRift(now)
        this.rafId = requestAnimationFrame(this.animate)
        return
      }
    }

    this.ctx.restore()
    this.rafId = requestAnimationFrame(this.animate)
  }

  stepCreeperSwarm(now, elapsed) {
    let lockedCount = 0

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]

      if (elapsed < p.delay) {
        const dx = Math.round(p.sx / this.snapStep) * this.snapStep
        const dy = Math.round(p.sy / this.snapStep) * this.snapStep
        this.ctx.fillStyle = p.faceColor
        this.ctx.fillRect(dx, dy, p.size, p.size)
        continue
      }

      const rawT = clamp((elapsed - p.delay) / p.duration)

      if (rawT >= 1) {
        p.x = p.tx
        p.y = p.ty
        if (!p.locked) {
          p.locked = true
          p.lockTime = now
        }
        lockedCount++

        const post = now - p.lockTime
        const slamY = p.isFace && post < 45 ? this.cellPx : 0
        this.ctx.fillStyle = p.faceColor
        this.ctx.fillRect(p.tx, p.ty + slamY, this.cellPx, this.cellPx)
      } else {
        const stepped = Math.floor(rawT * 14) / 14
        const ease = 1 - Math.pow(1 - stepped, 4)
        p.x = p.sx + (p.tx - p.sx) * ease
        p.y = p.sy + (p.ty - p.sy) * ease

        const dx = Math.round(p.x / this.snapStep) * this.snapStep
        const dy = Math.round(p.y / this.snapStep) * this.snapStep
        const sz = rawT > 0.7 ? this.cellPx : p.size
        this.ctx.fillStyle = p.faceColor
        this.ctx.fillRect(dx, dy, sz, sz)
      }
    }

    if (lockedCount === this.particles.length && elapsed > 820) {
      this.state = 'creeper_hold'
      this.stateStart = now
    }
  }

  stepFuse(now, elapsed) {
    if (elapsed >= FUSE_DURATION) {
      this.triggerBlast(now)
      return
    }

    const f = elapsed / FUSE_NORM
    const wobble = 1 + Math.sin(f * 100) * f * 0.01
    const s = Math.pow(clamp(f, 0, 1), 4)
    const scaleX = (1 + s * 0.4) * wobble
    const scaleY = (1 + s * 0.1) / wobble

    let solidWhite = false
    if (elapsed >= FUSE_DURATION - 50) {
      solidWhite = true
    } else {
      const interval = f < 0.5 ? 200 : f < 0.8 ? 100 : 50
      solidWhite = Math.floor(elapsed / interval) % 2 === 1
    }

    this.drawScaledCreeper(scaleX, scaleY, solidWhite)
  }

  stepBlast(now, dt, elapsed) {
    this.drawSmokeAndDust(now, dt)

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      const grav = (p.heavy ? 1950 : 1180) * this.dpr
      const drag = p.heavy ? 0.994 : 0.968
      const rest = p.heavy ? 0.26 : 0.48
      const slide = p.heavy ? 0.76 : 0.89
      const wallRest = p.heavy ? 0.3 : 0.45

      if (!p.grounded) {
        p.vy += grav * dt
        const dragPow = Math.pow(drag, dt * 60)
        p.vx *= dragPow
        p.vy *= dragPow
        p.x += p.vx * dt
        p.y += p.vy * dt

        if (p.x < 0) {
          p.x = 0
          p.vx = Math.abs(p.vx) * wallRest
        } else if (p.x + p.size > this.bufW) {
          p.x = this.bufW - p.size
          p.vx = -Math.abs(p.vx) * wallRest
        }
        if (p.y < 0) {
          p.y = 0
          p.vy = Math.abs(p.vy) * wallRest
        }

        if (p.y + p.size >= this.floorY) {
          p.y = this.floorY - p.size
          if (p.heavy && !p.bouncedOnce && p.vy > 260 * this.dpr && this.microShards.length < 180) {
            p.bouncedOnce = true
            const shardSz = Math.max(2, Math.floor(this.cellPx / 3))
            for (let k = 0; k < 2; k++) {
              this.microShards.push({
                x: p.x + p.size / 2,
                y: this.floorY - shardSz,
                vx: (k === 0 ? -1 : 1) * (120 + Math.random() * 140) * this.dpr,
                vy: -(160 + Math.random() * 80) * this.dpr,
                size: shardSz,
                color: p.faceColor,
                bornAt: now,
              })
            }
          }

          if (Math.abs(p.vy) < 48 * this.dpr) {
            p.vy = 0
            p.grounded = true
          } else {
            p.vy = -p.vy * rest
            p.vx *= 0.86
          }
        }
      } else {
        p.vx *= Math.pow(slide, dt * 60)
        p.x += p.vx * dt
        if (Math.abs(p.vx) < 10 * this.dpr) p.vx = 0
      }

      this.ctx.fillStyle = p.faceColor
      this.ctx.fillRect(p.x | 0, p.y | 0, p.size, p.size)
    }

    if (elapsed >= 1250) {
      this.triggerTextBuild(now)
    }
  }

  stepTextBuild(now, dt, elapsed) {
    let lockedCount = 0
    const P = this.logoP

    this.ctx.fillStyle = '#000000'
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      if (p.locked) {
        const t = p.logoTarget
        this.ctx.fillRect(t.x - P, t.y - P, P * 3, P * 3)
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      const t = p.logoTarget

      if (elapsed < p.delay) {
        this.ctx.fillStyle = p.faceColor
        this.ctx.fillRect(p.sx | 0, p.sy | 0, p.size, p.size)
        continue
      }

      const rawT = clamp((elapsed - p.delay) / p.duration)

      if (rawT >= 1) {
        p.x = t.x
        p.y = t.y
        if (!p.locked) {
          p.locked = true
          p.lockTime = now
        }
        lockedCount++

        this.ctx.fillStyle = t.color
        this.ctx.fillRect(t.x, t.y, P, P)
      } else {
        const u = 1 - Math.pow(1 - rawT, 3)
        const arcY = -Math.round(Math.sin(Math.PI * rawT) * P * 2.4)
        p.x = p.sx + (t.x - p.sx) * u
        p.y = p.sy + (t.y - p.sy) * u + arcY

        const sz = rawT > 0.65 ? P : p.size
        this.ctx.fillStyle = rawT > 0.55 ? t.color : p.faceColor
        this.ctx.fillRect(p.x | 0, p.y | 0, sz, sz)
      }
    }

    this.drawSmokeAndDust(now, dt)

    if (lockedCount === this.particles.length) {
      this.triggerTextStretch(now)
    }
  }

  stepTextStretch(now, dt, elapsed) {
    let allDone = true

    for (let li = 0; li < LOGO_SEQ.length; li++) {
      const localMs = elapsed - li * STRETCH_STAGGER
      if (localMs <= 0) {
        this.drawLetter3D(li, 1.0, 0, false)
        allDone = false
      } else if (localMs < STRETCH_DUR) {
        allDone = false
        const t = localMs / STRETCH_DUR

        let stretchY = 1.0
        if (t < 0.45) {
          const up = Math.floor((t / 0.45) * 4) / 4
          stretchY = 1.0 + up * 0.24
        } else {
          const down = Math.floor(((t - 0.45) / 0.55) * 4) / 4
          stretchY = 1.24 - down * 0.24
        }

        let depthLayers = 0
        if (t >= 0.72) depthLayers = 3
        else if (t >= 0.46) depthLayers = 2
        else if (t >= 0.2) depthLayers = 1

        if (depthLayers === 3 && !this.letterDustFired[li]) {
          this.letterDustFired[li] = true
          this.emitLetterDust(li, now)
        }

        this.drawLetter3D(li, stretchY, depthLayers, t >= 0.65)
      } else {
        if (!this.letterDustFired[li]) {
          this.letterDustFired[li] = true
          this.emitLetterDust(li, now)
        }
        this.drawLetter3D(li, 1.0, 3, true)
      }
    }

    this.drawSmokeAndDust(now, dt)

    if (allDone) {
      this.state = 'text_hold'
      this.stateStart = now
    }
  }

  triggerFuse(now) {
    for (const p of this.particles) {
      p.x = p.tx
      p.y = p.ty
      p.locked = true
    }
    this.state = 'fuse'
    this.stateStart = now
  }

  triggerBlast(now) {
    this.state = 'blast'
    this.stateStart = now
    this.shakeStart = now
    this.shakeStepIdx = -1
    this.microShards = []
    this.dustPops = []

    const cx = this.ox + this.facePx / 2
    const cy = this.oy + this.facePx / 2

    for (const p of this.particles) {
      const dx = p.tx + this.cellPx / 2 - cx
      const dy = p.ty + this.cellPx / 2 - cy
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.44

      p.x = p.tx
      p.y = p.ty
      p.grounded = false
      p.bouncedOnce = false
      p.locked = false

      if (p.heavy) {
        const speed = (340 + Math.random() * 260) * this.dpr
        p.vx = Math.cos(angle) * speed
        p.vy = Math.sin(angle) * speed - 180 * this.dpr
        p.size = this.cellPx
      } else {
        const speed = (680 + Math.random() * 540) * this.dpr
        p.vx = Math.cos(angle) * speed
        p.vy = Math.sin(angle) * speed - 310 * this.dpr
        p.size = Math.max(4, Math.round(this.cellPx * 0.55))
      }
    }

    this.spawnExplosionSmoke(now)
  }

  triggerTextBuild(now) {
    this.state = 'text_build'
    this.stateStart = now
    this.dustPops = []

    const nLogo = this.logoCells.length
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      const target = this.logoCells[i % nLogo]
      p.sx = p.x
      p.sy = p.y
      p.logoTarget = target

      const rowFromBottom = GLYPH_H - 1 - target.r
      p.delay = target.letterIdx * 75 + rowFromBottom * 12 + Math.floor(Math.random() * 16)
      p.duration = 290
      p.locked = false
      p.lockTime = 0
    }
  }

  triggerTextStretch(now) {
    this.state = 'text_stretch'
    this.stateStart = now
    this.letterDustFired = LOGO_SEQ.map(() => false)
  }

  triggerDimensionRift(now) {
    this.state = 'dimension_rift'
    this.stateStart = now
    this.shakeStart = now + RIFT_GROW_MS
    this.shakeStepIdx = -1

    this.riftSnapshot = document.createElement('canvas')
    this.riftSnapshot.width = this.bufW
    this.riftSnapshot.height = this.bufH
    const sctx = this.riftSnapshot.getContext('2d')
    sctx.imageSmoothingEnabled = false
    sctx.drawImage(this.canvas, 0, 0)

    this.riftBandH = Math.max(6, Math.round(10 * this.dpr))
    const numBands = Math.ceil(this.bufH / this.riftBandH)
    this.riftBands = []
    this.riftSparks = []

    for (let i = 0; i < numBands; i++) {
      const normY = ((i + 0.5) / numBands) * 2 - 1
      const h1 = hashCell(i, 7, 13)
      const h2 = hashCell(i, 19, 3)
      const jagLeft = ((h1 % 5) - 2) * this.riftBandH
      const jagRight = ((h2 % 5) - 2) * this.riftBandH
      const crackOffset =
        Math.round(Math.sin(i * 0.42) * 1.5 + ((h1 % 3) - 1)) *
        Math.max(3, Math.round(this.riftBandH * 0.55))

      this.riftBands.push({
        y: i * this.riftBandH,
        normY,
        jagLeft,
        jagRight,
        crackOffset,
        rimDepth: (2 + (h2 % 3)) * this.riftBandH,
      })
    }
  }

  spawnExplosionSmoke(now) {
    this.smokePuffs = []
    const cx = this.ox + this.facePx / 2
    const cy = this.oy + this.facePx / 2
    const baseCell = Math.max(6, Math.round(this.cellPx * 1.4))

    for (let i = 0; i < 26; i++) {
      const isInner = i < 12
      const angle = (i / (isInner ? 12 : 14)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45
      const dist =
        (isInner ? 0.15 + Math.random() * 0.35 : 0.42 + Math.random() * 0.48) * this.facePx
      this.smokePuffs.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        vx: Math.cos(angle) * (40 + Math.random() * 80) * this.dpr,
        vy: -(55 + Math.random() * 45) * this.dpr,
        bornAt: now + (isInner ? 0 : 40 + Math.random() * 90),
        baseCell,
      })
    }
  }

  emitLetterDust(letterIdx, now) {
    const baseCol = letterIdx * (GLYPH_W + KERNING)
    const y = this.logoStartY + (GLYPH_H + 3) * this.logoP
    const sz = Math.max(2, Math.floor(this.logoP / 2))

    for (const offsetCol of [0, 3, 7]) {
      const x = this.logoStartX + (baseCol + offsetCol) * this.logoP
      for (const dir of [-1, 1]) {
        this.dustPops.push({
          x: x + (dir > 0 ? this.logoP : 0),
          y,
          vx: dir * (50 + Math.random() * 55) * this.dpr,
          vy: -(32 + Math.random() * 28) * this.dpr,
          bornAt: now,
          baseSize: sz,
        })
      }
    }
  }

  updateShake(now, maxOverride = null) {
    const elapsed = now - this.shakeStart
    if (elapsed < 0 || elapsed >= 340) {
      this.shakeX = 0
      this.shakeY = 0
      return
    }
    const step = Math.floor(elapsed / 33)
    if (step !== this.shakeStepIdx) {
      this.shakeStepIdx = step
      const maxPx = maxOverride || Math.min(18, Math.max(8, Math.round(this.cellPx * 1.1)))
      const amp = Math.round(maxPx * Math.pow(1 - elapsed / 340, 2.2))
      const signX = step % 2 === 0 ? 1 : -1
      const signY = (step + 1) % 2 === 0 ? 1 : -1
      this.shakeX = signX * amp
      this.shakeY = signY * Math.round(amp * (0.5 + Math.random() * 0.5))
    }
  }

  buildStoneBackground() {
    const tile = document.createElement('canvas')
    const block = Math.max(12, Math.round(16 * this.dpr))
    tile.width = block * 4
    tile.height = block * 4
    const tctx = tile.getContext('2d')
    tctx.imageSmoothingEnabled = false

    const shades = ['#0d0d0d', '#111111', '#141414', '#0a0a0a']
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = (r * 7 + c * 13 + ((r ^ c) * 3)) % shades.length
        tctx.fillStyle = shades[idx]
        tctx.fillRect(c * block, r * block, block, block)
      }
    }
    this.bgPatternCanvas = tile
    this.bgPattern = this.ctx.createPattern(tile, 'repeat')
  }

  buildLogoCells() {
    const cssW = Math.floor(window.innerWidth)
    const cssH = Math.floor(window.innerHeight)
    const { logoP, logoStartX, logoStartY } = getPreloaderLogoMetrics(cssW, cssH, this.dpr)
    this.logoP = logoP
    this.logoStartX = logoStartX
    this.logoStartY = logoStartY

    const isSolid = (grid, r, c) =>
      r >= 0 && r < grid.length && c >= 0 && c < grid[0].length && grid[r][c] === '1'

    const cells = []
    const groups = LOGO_SEQ.map(() => [])

    LOGO_SEQ.forEach((key, letterIdx) => {
      const grid = GLYPHS[key]
      const baseCol = letterIdx * (GLYPH_W + KERNING)
      for (let r = 0; r < GLYPH_H; r++) {
        for (let c = 0; c < GLYPH_W; c++) {
          if (grid[r][c] === '1') {
            const gc = baseCol + c
            const cellObj = {
              letterIdx,
              r,
              c,
              gc,
              x: this.logoStartX + gc * this.logoP,
              y: this.logoStartY + r * this.logoP,
              color: getLogoDitherColor(letterIdx, c, r),
              isTop: !isSolid(grid, r - 1, c),
              isBottom: !isSolid(grid, r + 1, c),
            }
            cells.push(cellObj)
            groups[letterIdx].push(cellObj)
          }
        }
      }
    })

    this.logoCells = cells
    this.letterGroups = groups
  }

  initParticles() {
    const next = []
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const tx = this.ox + c * this.cellPx
        const ty = this.oy + r * this.cellPx
        const sx = Math.random() * (this.bufW - this.cellPx)
        const sy = Math.random() * (this.floorY - this.cellPx)

        const macroR = Math.floor(r / SUBDIV)
        const macroC = Math.floor(c / SUBDIV)
        const faceColor = FACE_MAP[macroR][macroC] === 1 ? CREEPER_CUTOUT : CREEPER_BODY
        const isFace = faceColor === CREEPER_CUTOUT
        const dist = Math.hypot(c - (GRID - 1) / 2, r - (GRID - 1) / 2)
        const maxD = Math.hypot(GRID / 2, GRID / 2)

        const delay = isFace
          ? 140 + Math.floor((dist / maxD) * 3) * 65 + Math.floor(Math.random() * 40)
          : Math.floor((1 - dist / maxD) * 4) * 70 + Math.floor(Math.random() * 50)
        const duration = isFace ? 320 : 580

        next.push({
          r,
          c,
          sx,
          sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          tx,
          ty,
          faceColor,
          isFace,
          heavy: Math.random() < 0.28,
          bouncedOnce: false,
          grounded: false,
          size: this.cellPx,
          delay,
          duration,
          locked: false,
          lockTime: 0,
          logoTarget: null,
        })
      }
    }
    this.particles = next
  }

  drawBackground() {
    if (this.bgPattern) {
      this.ctx.fillStyle = this.bgPattern
      this.ctx.fillRect(0, 0, this.bufW, this.bufH)
    } else {
      this.ctx.fillStyle = '#0d0d0d'
      this.ctx.fillRect(0, 0, this.bufW, this.bufH)
    }
  }

  drawScaledCreeper(scaleX, scaleY, solidWhite) {
    const cx = this.ox + this.facePx / 2
    const cy = this.oy + this.facePx / 2
    const scaledW = this.facePx * scaleX
    const scaledH = this.facePx * scaleY
    const left = cx - scaledW / 2
    const top = cy - scaledH / 2

    if (solidWhite) {
      const fx0 = Math.round(left)
      const fy0 = Math.round(top)
      const fx1 = Math.round(left + scaledW)
      const fy1 = Math.round(top + scaledH)
      this.ctx.fillStyle = '#ffffff'
      this.ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0)
      return
    }

    const uX = scaledW / 10
    const uY = scaledH / 10

    for (let r = 0; r < 10; r++) {
      const y0 = Math.round(top + r * uY)
      const y1 = Math.round(top + (r + 1) * uY)
      const h = y1 - y0
      for (let c = 0; c < 10; c++) {
        const x0 = Math.round(left + c * uX)
        const x1 = Math.round(left + (c + 1) * uX)
        this.ctx.fillStyle = FACE_MAP[r][c] === 1 ? CREEPER_CUTOUT : CREEPER_BODY
        this.ctx.fillRect(x0, y0, x1 - x0, h)
      }
    }

    const b = Math.max(3, Math.round(scaledH * 0.0165))
    const drawBevel = (c0, r0, span, color) => {
      const x0 = Math.round(left + c0 * uX)
      const x1 = Math.round(left + (c0 + span) * uX)
      const y0 = Math.round(top + r0 * uY)
      this.ctx.fillStyle = color
      this.ctx.fillRect(x0, y0, x1 - x0, b)
    }

    drawBevel(2, 2, 2, CREEPER_TOP_BEVEL)
    drawBevel(6, 2, 2, CREEPER_TOP_BEVEL)
    drawBevel(4, 4, 2, CREEPER_TOP_BEVEL)
    drawBevel(3, 5, 1, CREEPER_TOP_BEVEL)
    drawBevel(6, 5, 1, CREEPER_TOP_BEVEL)

    drawBevel(2, 4, 2, CREEPER_BOT_BEVEL)
    drawBevel(6, 4, 2, CREEPER_BOT_BEVEL)
    drawBevel(4, 7, 2, CREEPER_BOT_BEVEL)
    drawBevel(3, 8, 1, CREEPER_BOT_BEVEL)
    drawBevel(6, 8, 1, CREEPER_BOT_BEVEL)
  }

  drawSmokeAndDust(now, dt) {
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i]
      const age = now - s.bornAt
      if (age < 0) continue
      const frameIdx = Math.floor(age / 70)
      if (frameIdx >= SMOKE_FRAMES.length) {
        this.smokePuffs.splice(i, 1)
        continue
      }
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= Math.pow(0.88, dt * 15)

      const f = SMOKE_FRAMES[frameIdx]
      const sz = f.sizeMul * s.baseCell
      const sx = Math.round(s.x - sz / 2)
      const sy = Math.round(s.y - sz / 2)
      this.ctx.fillStyle = f.color

      if (f.notched) {
        const step = s.baseCell
        this.ctx.fillRect(sx, sy + step, sz, sz - step * 2)
        this.ctx.fillRect(sx + step, sy, sz - step * 2, sz)
      } else {
        this.ctx.fillRect(sx, sy, sz, sz)
      }
    }

    for (let i = this.microShards.length - 1; i >= 0; i--) {
      const m = this.microShards[i]
      const age = now - m.bornAt
      if (age >= 180) {
        this.microShards.splice(i, 1)
        continue
      }
      m.vy += 1600 * this.dpr * dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      if (m.y + m.size >= this.floorY) {
        m.y = this.floorY - m.size
        m.vy = 0
      }
      this.ctx.fillStyle = m.color
      this.ctx.fillRect(m.x | 0, m.y | 0, m.size, m.size)
    }

    for (let i = this.dustPops.length - 1; i >= 0; i--) {
      const d = this.dustPops[i]
      const age = now - d.bornAt
      const tick = Math.floor(age / 50)
      if (tick >= 3) {
        this.dustPops.splice(i, 1)
        continue
      }
      d.vy += 180 * this.dpr * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      const sz = Math.max(2, d.baseSize - tick)
      this.ctx.fillStyle = DUST_COLORS[tick]
      this.ctx.fillRect(d.x | 0, d.y | 0, sz, sz)
    }
  }

  drawLetter3D(letterIdx, stretchY, depthLayers, showBevels) {
    const cells = this.letterGroups[letterIdx]
    const P = this.logoP
    const baseY = this.logoStartY + GLYPH_H * P

    const rowY0 = (r) => Math.round(baseY - (GLYPH_H - r) * P * stretchY)
    const rowY1 = (r) => Math.round(baseY - (GLYPH_H - (r + 1)) * P * stretchY)

    this.ctx.fillStyle = '#000000'
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      const y0 = rowY0(cell.r)
      const h = Math.max(1, rowY1(cell.r) - y0)
      this.ctx.fillRect(cell.x - P, y0 - P, P * 3, h + depthLayers * P + P * 2)
    }

    for (let layer = depthLayers; layer >= 1; layer--) {
      const baseHex = DEPTH_COLORS[3 - layer]
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i]
        const y0 = rowY0(cell.r)
        const h = Math.max(1, rowY1(cell.r) - y0)
        const hVal = hashCell(cell.letterIdx, cell.c, cell.r + layer)
        this.ctx.fillStyle = hVal % 5 === 0 ? '#0d0d0d' : baseHex
        this.ctx.fillRect(cell.x, y0 + layer * P, P, h)
      }
    }

    const topRimH = Math.max(1, Math.floor(P / 2))
    const botRimH = Math.max(1, Math.floor(P / 4))

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      const y0 = rowY0(cell.r)
      const h = Math.max(1, rowY1(cell.r) - y0)

      this.ctx.fillStyle = cell.color
      this.ctx.fillRect(cell.x, y0, P, h)

      if (showBevels) {
        if (cell.isTop) {
          this.ctx.fillStyle = '#ffffff'
          this.ctx.fillRect(cell.x, y0, P, Math.min(topRimH, h))
        }
        if (cell.isBottom) {
          this.ctx.fillStyle = '#707070'
          this.ctx.fillRect(cell.x, y0 + h - Math.min(botRimH, h), P, Math.min(botRimH, h))
        }
      }
    }
  }

  drawDimensionRift(now, dt, elapsed) {
    this.updateShake(now, Math.max(6, Math.round(7 * this.dpr)))
    this.ctx.clearRect(0, 0, this.bufW, this.bufH)

    const cx = Math.round(this.bufW / 2)
    const lipPx = Math.max(2, Math.round(3 * this.dpr))
    const midRimPx = Math.max(4, Math.round(6 * this.dpr))
    const totalMs = RIFT_GROW_MS + RIFT_OPEN_MS

    const growT = clamp(elapsed / RIFT_GROW_MS)
    const growEase = growT < 0.5 ? 2 * growT * growT : 1 - Math.pow(-2 * growT + 2, 2) / 2

    const openT = clamp((elapsed - RIFT_GROW_MS) / RIFT_OPEN_MS)
    const openEase = Math.pow(openT, 1.9)

    const activeHalfNormY = 0.04 + growEase * 1.02
    const peakHalfW = 5 * this.dpr + growEase * (this.bufW * 0.085) + openEase * (this.bufW * 0.58)
    const shiftX = Math.round(growEase * (this.bufW * 0.04) + openEase * (this.bufW * 0.34))
    const tipExp = 0.58 * (1 - openEase)
    const jagScale = (0.35 + 0.65 * growEase) * (1 - openEase * 0.55)

    this.ctx.save()
    this.ctx.translate(this.shakeX | 0, this.shakeY | 0)

    for (let i = 0; i < this.riftBands.length; i++) {
      const b = this.riftBands[i]
      const y = b.y
      const h = Math.min(this.riftBandH, this.bufH - y)
      const absY = Math.abs(b.normY)

      if (absY > activeHalfNormY) {
        this.ctx.drawImage(this.riftSnapshot, 0, y, this.bufW, h, 0, y, this.bufW, h)
        continue
      }

      const tipRatio = clamp(1 - absY / activeHalfNormY)
      const rowHalfW = Math.round(peakHalfW * Math.pow(tipRatio, tipExp))
      const centerX = cx + b.crackOffset * (1 - openEase)

      const leftEdge = Math.round(centerX - rowHalfW + b.jagLeft * jagScale * tipRatio)
      const rightEdge = Math.round(centerX + rowHalfW + b.jagRight * jagScale * tipRatio)

      if (leftEdge > 0) {
        const drawW = Math.min(this.bufW, leftEdge)
        const srcX = Math.min(this.bufW - drawW, Math.max(0, shiftX))
        this.ctx.drawImage(this.riftSnapshot, srcX, y, drawW, h, 0, y, drawW, h)

        const outerVoidW = Math.min(
          drawW,
          Math.max(lipPx * 2, Math.round(b.rimDepth * (0.45 + 0.55 * growEase)))
        )
        this.ctx.fillStyle = '#000000'
        this.ctx.fillRect(leftEdge - outerVoidW, y, outerVoidW, h)

        if (outerVoidW > midRimPx + lipPx) {
          this.ctx.fillStyle = i % 2 === 0 ? '#3b3b3b' : '#1f1f1f'
          this.ctx.fillRect(leftEdge - midRimPx - lipPx, y, midRimPx, h)
        }

        this.ctx.fillStyle = '#ffffff'
        this.ctx.fillRect(leftEdge - lipPx, y, lipPx, h)

        if (openT < 0.85 && this.riftSparks.length < 120 && Math.random() < (openT > 0 ? 0.03 : 0.012)) {
          this.riftSparks.push({
            x: leftEdge - lipPx,
            y,
            vx: -(90 + Math.random() * 240) * this.dpr,
            vy: (Math.random() - 0.5) * 40 * this.dpr,
            w: Math.max(5, Math.round((6 + Math.random() * 14) * this.dpr)),
            h: Math.max(3, Math.round(this.riftBandH * 0.6)),
            color: Math.random() > 0.4 ? '#ffffff' : '#000000',
            bornAt: now,
          })
        }
      }

      if (rightEdge < this.bufW) {
        const rx = Math.max(0, rightEdge)
        const drawW = this.bufW - rx
        const srcX = Math.max(0, rx - shiftX)
        const clampedSrcW = Math.min(drawW, this.bufW - srcX)
        if (clampedSrcW > 0) {
          this.ctx.drawImage(this.riftSnapshot, srcX, y, clampedSrcW, h, rx, y, clampedSrcW, h)
        }

        const outerVoidW = Math.min(
          drawW,
          Math.max(lipPx * 2, Math.round(b.rimDepth * (0.45 + 0.55 * growEase)))
        )
        this.ctx.fillStyle = '#000000'
        this.ctx.fillRect(rx, y, outerVoidW, h)

        if (outerVoidW > midRimPx + lipPx) {
          this.ctx.fillStyle = i % 2 === 0 ? '#1f1f1f' : '#3b3b3b'
          this.ctx.fillRect(rx + lipPx, y, midRimPx, h)
        }

        this.ctx.fillStyle = '#ffffff'
        this.ctx.fillRect(rx, y, lipPx, h)

        if (openT < 0.85 && this.riftSparks.length < 120 && Math.random() < (openT > 0 ? 0.03 : 0.012)) {
          this.riftSparks.push({
            x: rx,
            y,
            vx: (90 + Math.random() * 240) * this.dpr,
            vy: (Math.random() - 0.5) * 40 * this.dpr,
            w: Math.max(5, Math.round((6 + Math.random() * 14) * this.dpr)),
            h: Math.max(3, Math.round(this.riftBandH * 0.6)),
            color: Math.random() > 0.4 ? '#ffffff' : '#000000',
            bornAt: now,
          })
        }
      }
    }

    for (let i = this.riftSparks.length - 1; i >= 0; i--) {
      const sp = this.riftSparks[i]
      const age = now - sp.bornAt
      if (age >= 220) {
        this.riftSparks.splice(i, 1)
        continue
      }
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      const w = age > 120 ? Math.max(3, sp.w >> 1) : sp.w
      this.ctx.fillStyle = sp.color
      this.ctx.fillRect(sp.x | 0, sp.y | 0, w, sp.h)
    }

    this.ctx.restore()

    if (elapsed >= totalMs + 140 && this.riftSparks.length === 0) {
      this.state = 'done'
      this.canvas.classList.add('done')
      document.body.classList.remove('intro-locked')
      if (this.onComplete) this.onComplete()
    }
  }
}
