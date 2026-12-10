import {
  SHADER_CONFIG,
  VERTEX_SHADER_SRC,
  FRAGMENT_SHADER_SRC,
  VoxelChunkGenerator,
} from './voxelShaderSources'

const {
  renderScale,
  blockPx,
  drawDist,
  lodPrefab,
  camAlt,
  chunk: CHUNK,
  grid: GRID,
  syncRadius: SYNC_RADIUS,
  loadRadius: LOAD_RADIUS,
  chunksPerFrame: CHUNKS_PER_FRAME,
} = SHADER_CONFIG

const TEX = CHUNK * GRID

function randFloat() {
  if (window.crypto?.getRandomValues) {
    const buf = new Uint32Array(1)
    window.crypto.getRandomValues(buf)
    return buf[0] / 4294967296
  }
  return Math.random()
}

export class VoxelShaderEngine {
  constructor(canvas) {
    this.canvas = canvas
    this.gl = null
    this.prog = null
    this.buf = null
    this.worldTex = null
    this.rafId = null
    this.destroyed = false
    this.paused = false

    this.worldSeed = { x: randFloat() * 100.0, y: randFloat() * 100.0 }
    this.camPos = { x: (randFloat() - 0.5) * 4000.0, z: (randFloat() - 0.5) * 4000.0 }
    this.baseYaw = randFloat() * Math.PI * 2.0
    this.targetYaw = this.baseYaw
    this.retargetAt = 20
    this.sunAzimuth = randFloat() * Math.PI * 2.0
    this.sunElevation = ((26 + randFloat() * 34) * Math.PI) / 180.0
    this.flightSpeed = 1.45 + randFloat() * 0.55

    this.mouse = { tx: 0, ty: 0, cx: 0, cy: 0 }
    this.scrollTarget = { progress: 0, boundaryProximity: 0 }
    this.scrollActive = { progress: 0, boundaryProximity: 0 }
    this.lastNow = performance.now()
    this.elapsed = 0

    this.worldGen = new VoxelChunkGenerator(this.worldSeed)
    this.ownerX = new Int32Array(GRID * GRID).fill(2147483647)
    this.ownerZ = new Int32Array(GRID * GRID).fill(2147483647)
    this.reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )

    this.handlePointerMove = this.handlePointerMove.bind(this)
    this.handleResize = this.handleResize.bind(this)
    this.handleVisibility = this.handleVisibility.bind(this)
    this.renderLoop = this.renderLoop.bind(this)
  }

  start() {
    const gl = this.canvas.getContext('webgl', { antialias: false })
    if (!gl) return
    this.gl = gl

    this.initPipeline(gl)
    this.streamChunks(Infinity, SYNC_RADIUS)
    this.handleResize()

    window.addEventListener('pointermove', this.handlePointerMove, { passive: true })
    window.addEventListener('resize', this.handleResize)
    document.addEventListener('visibilitychange', this.handleVisibility)

    // Render initial frame immediately; animate only if motion is allowed
    this.drawFrame(0)
    if (!this.reducedMotion) {
      this.lastNow = performance.now()
      this.rafId = requestAnimationFrame(this.renderLoop)
    }
  }

  setPaused(paused) {
    this.paused = paused
    if (!paused && !this.destroyed && !this.reducedMotion && !this.rafId) {
      this.lastNow = performance.now()
      this.rafId = requestAnimationFrame(this.renderLoop)
    }
  }

  setScrollTelemetry({ progress = 0, boundaryProximity = 0 } = {}) {
    if (this.reducedMotion) return
    this.scrollTarget.progress = Math.max(0, Math.min(1, progress))
    this.scrollTarget.boundaryProximity = Math.max(0, Math.min(1, boundaryProximity))
  }

  destroy() {
    this.destroyed = true
    cancelAnimationFrame(this.rafId)
    this.rafId = null

    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('resize', this.handleResize)
    document.removeEventListener('visibilitychange', this.handleVisibility)

    const gl = this.gl
    if (gl) {
      if (this.worldTex) gl.deleteTexture(this.worldTex)
      if (this.buf) gl.deleteBuffer(this.buf)
      if (this.prog) gl.deleteProgram(this.prog)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }

  handlePointerMove(e) {
    const w = window.innerWidth || 1
    const h = window.innerHeight || 1
    this.mouse.tx = (e.clientX / w) * 2 - 1
    this.mouse.ty = -((e.clientY / h) * 2 - 1)
  }

  handleVisibility() {
    if (!document.hidden && !this.paused && !this.destroyed && !this.reducedMotion && !this.rafId) {
      this.lastNow = performance.now()
      this.rafId = requestAnimationFrame(this.renderLoop)
    }
  }

  handleResize() {
    if (!this.gl) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, Math.round(((window.innerWidth * dpr) / blockPx) * renderScale))
    const h = Math.max(1, Math.round(((window.innerHeight * dpr) / blockPx) * renderScale))
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
      this.gl.viewport(0, 0, w, h)
      if (this.reducedMotion || this.paused) {
        this.drawFrame(0)
      }
    }
  }

  initPipeline(gl) {
    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s))
      }
      return s
    }

    const prog = gl.createProgram()
    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER_SRC)
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC)
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    gl.useProgram(prog)
    this.prog = prog

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    this.buf = buf

    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const worldTex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, worldTex)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TEX, TEX, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(TEX * TEX * 4))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.worldTex = worldTex

    const loc = (n) => gl.getUniformLocation(prog, n)
    this.uniforms = {
      uResolution: loc('uResolution'),
      uTime: loc('uTime'),
      uMouse: loc('uMouse'),
      uSeed: loc('uSeed'),
      uCamPos: loc('uCamPos'),
      uCamYaw: loc('uCamYaw'),
      uSunAzimuth: loc('uSunAzimuth'),
      uSunElevation: loc('uSunElevation'),
      uShadeSteps: loc('uShadeSteps'),
      uDither: loc('uDither'),
      uEdge: loc('uEdge'),
      uParallax: loc('uParallax'),
      uContrast: loc('uContrast'),
      uDrawDist: loc('uDrawDist'),
      uLodPrefab: loc('uLodPrefab'),
      uCamAlt: loc('uCamAlt'),
    }
    gl.uniform1i(loc('uWorld'), 0)
  }

  streamChunks(maxCount, radius) {
    const gl = this.gl
    const wrap = (a) => ((a % GRID) + GRID) % GRID
    const ccx = Math.floor(this.camPos.x / CHUNK)
    const ccz = Math.floor(this.camPos.z / CHUNK)
    let made = 0

    for (let r = 0; r <= radius; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue
          const cx = ccx + dx
          const cz = ccz + dz
          const sx = wrap(cx)
          const sz = wrap(cz)
          const slot = sz * GRID + sx
          if (this.ownerX[slot] === cx && this.ownerZ[slot] === cz) continue

          const data = this.worldGen.genChunk(cx, cz)
          gl.bindTexture(gl.TEXTURE_2D, this.worldTex)
          gl.texSubImage2D(gl.TEXTURE_2D, 0, sx * CHUNK, sz * CHUNK, CHUNK, CHUNK, gl.RGBA, gl.UNSIGNED_BYTE, data)
          this.ownerX[slot] = cx
          this.ownerZ[slot] = cz
          if (++made >= maxCount) return
        }
      }
    }
  }

  renderLoop(now) {
    if (this.destroyed || this.paused || document.hidden) {
      this.rafId = null
      return
    }

    const dt = Math.min((now - this.lastNow) * 0.001, 0.1)
    this.lastNow = now
    this.elapsed += dt

    this.handleResize()
    this.drawFrame(dt)
    this.rafId = requestAnimationFrame(this.renderLoop)
  }

  drawFrame(dt) {
    if (dt > 0) {
      if (this.elapsed >= this.retargetAt) {
        this.targetYaw = randFloat() * Math.PI * 2.0
        this.retargetAt = this.elapsed + 25 + randFloat() * 35
      }
      const diff =
        (((this.targetYaw - this.baseYaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) %
          (2 * Math.PI) -
        Math.PI
      this.baseYaw += diff * Math.min(1, dt * 0.35)
      this.camPos.x += Math.sin(this.baseYaw) * this.flightSpeed * dt
      this.camPos.z += Math.cos(this.baseYaw) * this.flightSpeed * dt

      this.streamChunks(CHUNKS_PER_FRAME, LOAD_RADIUS)

      this.mouse.cx += (this.mouse.tx - this.mouse.cx) * 0.08
      this.mouse.cy += (this.mouse.ty - this.mouse.cy) * 0.08

      const lerpScroll = Math.min(1, dt * 8.0)
      this.scrollActive.progress += (this.scrollTarget.progress - this.scrollActive.progress) * lerpScroll
      this.scrollActive.boundaryProximity +=
        (this.scrollTarget.boundaryProximity - this.scrollActive.boundaryProximity) * lerpScroll
    }

    const prog = this.reducedMotion ? 0 : this.scrollActive.progress
    const seamPulse = this.reducedMotion ? 0 : this.scrollActive.boundaryProximity

    const gl = this.gl
    const u = this.uniforms
    gl.uniform2f(u.uResolution, this.canvas.width, this.canvas.height)
    gl.uniform1f(u.uTime, this.elapsed)
    gl.uniform2f(u.uMouse, this.mouse.cx, this.mouse.cy)
    gl.uniform2f(u.uSeed, this.worldSeed.x, this.worldSeed.y)
    gl.uniform2f(u.uCamPos, this.camPos.x, this.camPos.z)
    gl.uniform1f(u.uCamYaw, this.baseYaw)
    gl.uniform1f(u.uSunAzimuth, this.sunAzimuth)
    gl.uniform1f(u.uSunElevation, this.sunElevation + (prog - 0.5) * 0.14)
    gl.uniform1f(u.uShadeSteps, 5.0)
    gl.uniform1f(u.uDither, 0.35 + seamPulse * 0.17)
    gl.uniform1f(u.uEdge, 0.28 + seamPulse * 0.06)
    gl.uniform1f(u.uParallax, 0.65)
    gl.uniform1f(u.uContrast, 1.15 + seamPulse * 0.16 + prog * 0.04)
    gl.uniform1f(u.uDrawDist, drawDist)
    gl.uniform1f(u.uLodPrefab, drawDist * lodPrefab)
    gl.uniform1f(u.uCamAlt, camAlt - Math.sin(prog * Math.PI) * 1.4)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
