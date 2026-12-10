import { useEffect, useRef } from 'react'
import { useLenis } from './SmoothScroll'
import { clamp } from './intro/introConstants'

const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
]

const DITHER_PALETTE = ['#101012', '#38383c', '#6e6e73', '#a6a6ab', '#d8d8da', '#f5f5f5']

// Precomputed 4x4 ordered Bayer repeating alpha masks (levels 1..4) for Stage 1 (DITHER)
const BAYER_DITHER_MASKS = [0, 2, 4, 6, 8].map((cut) => {
  let d = ''
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const rank = Math.round(BAYER_4X4[(r << 2) | c] * 16)
      if (rank >= cut) d += `M${c} ${r}h1v1h-1Z`
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4" shape-rendering="crispEdges"><path fill="#fff" d="${d}"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})

const DITHER_FILTERS = [
  '',
  'grayscale(0.55) contrast(1.18) url(#mc-pix-1)',
  'grayscale(0.85) contrast(1.32) url(#mc-pix-1)',
  'grayscale(1) contrast(1.48) url(#mc-pix-2)',
  'grayscale(1) contrast(1.62) url(#mc-pix-2)',
]

const SEAM_CONFIG = {
  'hero-about': { index: 1, mode: 'obsidian-stone', prev: 'hero', next: 'about' },
  'about-experience': { index: 2, mode: 'upward-bedrock', prev: 'about', next: 'experience' },
  'experience-skills': { index: 3, mode: 'downward-bedrock', prev: 'experience', next: 'skills' },
  'skills-projects': { index: 4, mode: 'chalk-terrace', prev: 'skills', next: 'projects' },
  'projects-contact': { index: 5, mode: 'chalk-terrace', prev: 'projects', next: 'contact' },
}

const SECTION_KEYS = ['hero', 'about', 'experience', 'skills', 'projects', 'contact']

// Unit cube quads in local 3D space (Y-down screen convention: top is y = -1, bottom is y = +1)
const BODY_FACES = [
  { id: 0, normal: [0, 0, 1], verts: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { id: 1, normal: [0, 0, -1], verts: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
  { id: 2, normal: [-1, 0, 0], verts: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { id: 3, normal: [1, 0, 0], verts: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { id: 4, normal: [0, 1, 0], verts: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
]

const CORE_FACE = {
  id: 5,
  normal: [0, -1, 0],
  isCore: true,
  verts: [[-0.9, -0.9, -0.9], [0.9, -0.9, -0.9], [0.9, -0.9, 0.9], [-0.9, -0.9, 0.9]],
}

const TOP_LID_VERTS = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]

function bayerThreshold(col, row) {
  return BAYER_4X4[((row & 3) << 2) | (col & 3)]
}

function quantize(val, step) {
  return Math.round(val / step) * step
}

function hashWide(seed, n, row) {
  let h = (Math.imul(seed + 1, 374761393) ^ Math.imul(n + 11, 668265263) ^ Math.imul(row + 3, 2147483647)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function plateauHeight(seed, col, clusterWidth = 4) {
  const macroIdx = Math.floor(col / clusterWidth)
  const midIdx = Math.floor(col / Math.max(2, clusterWidth - 2))
  const macroH = hashWide(seed, macroIdx, 11)
  const midH = hashWide(seed + 17, midIdx, 5)
  const microH = hashWide(seed + 43, col, 7)
  return macroH * 0.62 + midH * 0.23 + microH * 0.15
}

function inferPieceTone(el) {
  const explicit = el.getAttribute('data-mc-tone')
  if (explicit === 'ink' || explicit === 'card' || explicit === 'mixed') return explicit
  if (el.querySelector('.mc-card-shell, .accordion-slice, .project-poster')) return 'card'
  if (el.querySelector('h1, h2') && !el.querySelector('img')) return 'ink'
  return 'mixed'
}

function buildMediaBuffer(sourceEl) {
  if (!sourceEl) return null
  const isCanvas = sourceEl.tagName === 'CANVAS'
  const srcW = isCanvas ? sourceEl.width : sourceEl.naturalWidth
  const srcH = isCanvas ? sourceEl.height : sourceEl.naturalHeight
  if (!srcW || !srcH || (!isCanvas && !sourceEl.complete)) return null

  const targetW = isCanvas ? 128 : 64
  const c = document.createElement('canvas')
  c.width = targetW
  c.height = Math.max(24, Math.round((srcH / srcW) * targetW))
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  g.imageSmoothingEnabled = false
  try {
    g.drawImage(sourceEl, 0, 0, c.width, c.height)
    const data = g.getImageData(0, 0, c.width, c.height).data
    return { canvas: c, width: c.width, height: c.height, data }
  } catch {
    return null
  }
}

function cellHasOpaqueMedia(buf, u0, v0, uw, vhNorm) {
  if (!buf?.data) return true
  const x0 = Math.max(0, Math.floor(u0 * buf.width))
  const y0 = Math.max(0, Math.floor(v0 * buf.height))
  const x1 = Math.min(buf.width, Math.ceil((u0 + uw) * buf.width))
  const y1 = Math.min(buf.height, Math.ceil((v0 + vhNorm) * buf.height))
  const stepX = Math.max(1, Math.floor((x1 - x0) / 3))
  const stepY = Math.max(1, Math.floor((y1 - y0) / 3))
  for (let y = y0; y < y1; y += stepY) {
    for (let x = x0; x < x1; x += stepX) {
      if (buf.data[(y * buf.width + x) * 4 + 3] > 24) return true
    }
  }
  return false
}

function sampleMinecraftBlockTex(tu, tv, faceId) {
  if (tu === 0 || tu === 15 || tv === 0 || tv === 15) return -1

  let base = 0.58
  if (tu === 1 || tv === 1) base += 0.24
  else if (tu === 14 || tv === 14) base -= 0.22

  const isHorizMortar = tv === 7 || tv === 8
  const isVertMortar = (tv < 7 && tu === 8) || (tv > 8 && (tu === 4 || tu === 12))
  if (isHorizMortar || isVertMortar) {
    base -= 0.28
  } else if (tv === 9 || (tv < 7 && tu === 9) || (tv > 8 && (tu === 5 || tu === 13))) {
    base += 0.14
  }

  const grain = (hashWide(faceId * 13 + 7, tu, tv) - 0.5) * 0.24
  const edgeDist = Math.min(tu, 15 - tu, tv, 15 - tv)
  const ao = edgeDist <= 2 ? -0.07 : 0
  return clamp(base + grain + ao, 0.08, 0.98)
}

function rotatePoint(pt, cosY, sinY, cosX, sinX) {
  const x1 = pt[0] * cosY + pt[2] * sinY
  const z1 = -pt[0] * sinY + pt[2] * cosY
  const y2 = pt[1] * cosX - z1 * sinX
  const z2 = pt[1] * sinX + z1 * cosX
  return [x1, y2, z2]
}

function rasterizeDitheredTriangle(ctx, p0, p1, p2, uv0, uv1, uv2, opts) {
  const { px, faceLight, faceId, fillThreshold, isCore, chargeFlash, isLid } = opts
  const minX = Math.floor(Math.min(p0[0], p1[0], p2[0]) / px)
  const maxX = Math.ceil(Math.max(p0[0], p1[0], p2[0]) / px)
  const minY = Math.floor(Math.min(p0[1], p1[1], p2[1]) / px)
  const maxY = Math.ceil(Math.max(p0[1], p1[1], p2[1]) / px)

  const denom = (p1[1] - p2[1]) * (p0[0] - p2[0]) + (p2[0] - p1[0]) * (p0[1] - p2[1])
  if (Math.abs(denom) < 1e-4) return
  const invDenom = 1 / denom

  for (let gy = minY; gy <= maxY; gy++) {
    const sy = (gy + 0.5) * px
    for (let gx = minX; gx <= maxX; gx++) {
      const sx = (gx + 0.5) * px
      const w0 = ((p1[1] - p2[1]) * (sx - p2[0]) + (p2[0] - p1[0]) * (sy - p2[1])) * invDenom
      const w1 = ((p2[1] - p0[1]) * (sx - p2[0]) + (p0[0] - p2[0]) * (sy - p2[1])) * invDenom
      const w2 = 1 - w0 - w1
      if (w0 < -0.01 || w1 < -0.01 || w2 < -0.01) continue

      const bayer = bayerThreshold(gx, gy)
      if (fillThreshold < 0.99 && bayer > fillThreshold) continue

      if (isCore) {
        const u = clamp(w0 * uv0[0] + w1 * uv1[0] + w2 * uv2[0], 0, 1)
        const v = clamp(w0 * uv0[1] + w1 * uv1[1] + w2 * uv2[1], 0, 1)
        const centerDist = Math.hypot(u - 0.5, v - 0.5)
        // Pitch-black event horizon singularity surrounded by a crisp Bayer-dithered photon ring
        if (centerDist < 0.29) {
          ctx.fillStyle = '#050506'
        } else if (centerDist < 0.4) {
          ctx.fillStyle = bayer > 0.35 ? '#f5f5f5' : '#6e6e73'
        } else {
          ctx.fillStyle = bayer > 0.55 ? '#26262a' : '#101012'
        }
        ctx.fillRect(gx * px, gy * px, px, px)
        continue
      }

      const u = clamp(w0 * uv0[0] + w1 * uv1[0] + w2 * uv2[0], 0, 0.999)
      const v = clamp(w0 * uv0[1] + w1 * uv1[1] + w2 * uv2[1], 0, 0.999)
      const tu = Math.floor(u * 16)
      const tv = Math.floor(v * 16)
      const texVal = sampleMinecraftBlockTex(tu, tv, faceId)

      if (texVal < 0) {
        ctx.fillStyle = chargeFlash > 0.65 && bayer > 0.5 ? '#d8d8da' : '#101012'
        ctx.fillRect(gx * px, gy * px, px, px)
        continue
      }

      const lidBoost = isLid ? 0.14 : 0
      const rawLum = texVal * (0.36 + faceLight * 0.78) + lidBoost + chargeFlash * 0.42
      const dithered = clamp(rawLum + (bayer - 0.5) * 0.32, 0, 1)
      const palIdx = Math.min(DITHER_PALETTE.length - 1, Math.floor(dithered * DITHER_PALETTE.length))
      ctx.fillStyle = DITHER_PALETTE[palIdx]
      ctx.fillRect(gx * px, gy * px, px, px)
    }
  }
}

/**
 * Computes the exact 3D cube pose and top blackhole opening coordinates once per frame
 * so cube base, blackhole accretion vortex, chunk orbital physics, and floating top lid
 * stay pixel-aligned across all stages:
 * - Stage 2 (0.22..0.36): Cube emerges & begins cracking top lid open.
 * - Stage 3 (0.36..0.56): Top lid wide open! Blackhole vortex at top mouth sucks ALL chunks in!
 * - Forge Action (0.56..0.66): Lid snaps shut (0.56..0.60) + white-dither charge -> 360-deg leap-spin (0.60..0.64) -> slam lid wide open (0.64..0.66).
 * - Reverse Build (0.66..0.92): Open top whitehole blasts chunks UP & OUT (0.66..0.80), then shrinks & Bayer-dissolves (0.80..0.92).
 */
function computeCubePose({ cubeX, cubeY, cell, progress, dpr }) {
  const p = progress
  if (p < 0.18 || p > 0.89) return null

  const px = Math.max(4, Math.round((window.innerWidth < 640 ? 4 : 5) * dpr))

  let scaleX = 1
  let scaleY = 1
  let leapY = 0
  let rotYDeg = -225
  let rotXDeg = -32
  let chargeFlash = 0
  let openT = 0

  if (p < 0.3) {
    // Stage 2 (CHUNK): Cube emerges & starts lifting top lid right before suction
    const t2 = clamp((p - 0.18) / 0.12)
    const s = 0.28 + t2 * 0.42
    scaleX = s
    scaleY = s
    rotYDeg = -225 + t2 * 65
    openT = clamp((p - 0.25) / 0.05) * 0.55
  } else if (p < 0.48) {
    // Stage 3 (TOP BLACKHOLE SUCK): Top lid lifts wide open exposing top blackhole vortex!
    const t3 = clamp((p - 0.3) / 0.18)
    const s = 0.7 + t3 * 0.34
    scaleX = s
    scaleY = s
    rotYDeg = -160 + t3 * 115
    openT = 0.55 + clamp(t3 / 0.22) * 0.45
  } else if (p < 0.51) {
    // Forge A: Top lid snaps shut trapping all chunks + squash & white-dither forge charge!
    const tfA = clamp((p - 0.48) / 0.03)
    const sq = Math.sin(tfA * Math.PI)
    scaleX = 1.04 + sq * 0.24
    scaleY = 1.04 - sq * 0.24
    chargeFlash = sq * 0.95
    openT = clamp(1 - tfA * 2.4)
    rotYDeg = -45
    rotXDeg = -32 + sq * 8
  } else if (p < 0.54) {
    // Forge B: Leap upward + rapid 360-deg Minecraft Forge Spin (lid sealed shut!)
    const tfB = clamp((p - 0.51) / 0.03)
    const arc = Math.sin(tfB * Math.PI)
    leapY = -arc * cell * 5.8
    scaleX = 1.06 + arc * 0.1
    scaleY = 1.06 + arc * 0.1
    chargeFlash = (1 - tfB) * 0.55
    openT = 0
    rotYDeg = -45 + tfB * 360
    rotXDeg = -32 - arc * 12
  } else if (p < 0.56) {
    // Forge C: Slam impact + pop top lid wide open for top whitehole chunk eruption!
    const tfC = clamp((p - 0.54) / 0.02)
    const slam = Math.sin(tfC * Math.PI)
    scaleX = 1.06 + slam * 0.18
    scaleY = 1.06 - slam * 0.14
    openT = tfC * 0.9
    chargeFlash = slam * 0.75
    rotYDeg = 315
  } else {
    // Reverse Build: Top lid stays open erupting chunks (0.56..0.77), then shrinks & dissolves (0.77..0.89)
    const tOut = clamp((p - 0.56) / 0.33)
    const outScale = tOut > 0.64 ? clamp(1 - (tOut - 0.64) / 0.35) : 1
    scaleX = 1.04 * outScale
    scaleY = 1.04 * outScale
    openT = tOut > 0.68 ? clamp(1 - (tOut - 0.68) / 0.22) : 0.9 + clamp(tOut / 0.12) * 0.1
    rotYDeg = 315 + tOut * 110
  }

  const fillCurve =
    p < 0.26 ? clamp((p - 0.18) / 0.08) : p > 0.79 ? clamp(1 - (p - 0.79) / 0.1) : 1
  const fillThreshold = Math.pow(fillCurve, 0.76)
  if (scaleX <= 0.05 || fillThreshold <= 0.04) return null

  const radX = Math.round(cell * 6.8 * scaleX)
  const radY = Math.round(cell * 6.8 * scaleY)
  const radAvg = (radX + radY) * 0.5

  const rotY = (rotYDeg * Math.PI) / 180
  const rotX = (rotXDeg * Math.PI) / 180
  const cosY = Math.cos(rotY)
  const sinY = Math.sin(rotY)
  const cosX = Math.cos(rotX)
  const sinX = Math.sin(rotX)

  const cx = quantize(cubeX, px)
  const cy = quantize(cubeY + leapY, px)

  // Project exact center of CORE_FACE (0, -0.92, 0) to get pixel-accurate top blackhole mouth!
  const [, mouthRotY, mouthRotZ] = rotatePoint([0, -0.92, 0], cosY, sinY, cosX, sinX)
  const mouthPersp = 6.2 / (6.2 - mouthRotZ)
  const mouthX = cx
  const mouthY = quantize(cy + mouthRotY * radY * mouthPersp, px)

  return {
    p,
    px,
    cell,
    dpr,
    cubeX,
    cubeY,
    cx,
    cy,
    leapY,
    radX,
    radY,
    radAvg,
    cosY,
    sinY,
    cosX,
    sinX,
    chargeFlash,
    openT,
    fillThreshold,
    mouthX,
    mouthY,
    mouthXCss: mouthX / dpr,
    mouthYCss: mouthY / dpr,
  }
}

function projectCubeFace(face, pose) {
  const { cosY, sinY, cosX, sinX, cx, cy, radX, radY, openT } = pose
  const lx = -0.45
  const ly = -0.82
  const lz = 0.42

  const transformed = face.verts.map((v) => rotatePoint(v, cosY, sinY, cosX, sinX))
  const projected = transformed.map(([x, y, z]) => {
    const persp = 6.2 / (6.2 - z)
    return [cx + x * radX * persp, cy + y * radY * persp, z]
  })

  const ax = projected[1][0] - projected[0][0]
  const ay = projected[1][1] - projected[0][1]
  const bx = projected[2][0] - projected[0][0]
  const by = projected[2][1] - projected[0][1]
  const cross = ax * by - ay * bx
  if (!face.isLid && !face.isCore && cross <= 0) return null

  const rn = rotatePoint(face.normal, cosY, sinY, cosX, sinX)
  const ndotl = clamp(rn[0] * lx + rn[1] * ly + rn[2] * lz, 0, 1)
  const avgZ = (transformed[0][2] + transformed[1][2] + transformed[2][2] + transformed[3][2]) * 0.25

  return {
    face,
    projected,
    avgZ: avgZ + (face.isLid && openT > 0.04 ? 0.65 : 0),
    faceLight: face.isLid ? Math.max(0.84, ndotl) : 0.2 + ndotl * 0.8,
  }
}

/**
 * Draws the Bayer-dithered pixel Blackhole Accretion Disk + Photon Ring + Spiral Arms
 * hovering right inside the open top mouth of the cube!
 */
function drawTopBlackholeVortex(ctx, pose) {
  const { p, px, radAvg, mouthX, mouthY, openT } = pose
  if (openT <= 0.12) return

  const isSucking = p >= 0.28 && p <= 0.49
  const isReleasing = p >= 0.55 && p <= 0.8
  if (!isSucking && !isReleasing) return

  const strength = isSucking
    ? Math.sin(clamp((p - 0.28) / 0.21) * Math.PI) * openT
    : Math.sin(clamp((p - 0.55) / 0.25) * Math.PI) * openT
  if (strength <= 0.05) return

  const diskRx = radAvg * (1.55 + strength * 0.65)
  const diskRy = diskRx * 0.36
  const dir = isSucking ? 1 : -1

  // 1. Event Horizon dark gravity well ellipse + crisp white/silver Bayer Photon Ring
  const wellHalfX = Math.max(3, Math.round((radAvg * 0.68) / px))
  const wellHalfY = Math.max(2, Math.round((radAvg * 0.24) / px))
  const mGx = Math.round(mouthX / px)
  const mGy = Math.round(mouthY / px)
  for (let dy = -wellHalfY; dy <= wellHalfY; dy++) {
    for (let dx = -wellHalfX; dx <= wellHalfX; dx++) {
      const ell = (dx * dx) / (wellHalfX * wellHalfX + 0.1) + (dy * dy) / (wellHalfY * wellHalfY + 0.1)
      if (ell > 1.28) continue
      const bayer = bayerThreshold(mGx + dx, mGy + dy)
      if (ell <= 0.62) {
        ctx.fillStyle = '#050506'
        ctx.fillRect((mGx + dx) * px, (mGy + dy) * px, px, px)
      } else if (ell <= 0.96) {
        if (bayer < 0.78) {
          ctx.fillStyle = bayer < 0.42 ? '#ffffff' : '#a6a6ab'
          ctx.fillRect((mGx + dx) * px, (mGy + dy) * px, px, px)
        }
      } else if (bayer < strength * 0.48) {
        ctx.fillStyle = '#101012'
        ctx.fillRect((mGx + dx) * px, (mGy + dy) * px, px, px)
      }
    }
  }

  // 2. Logarithmic Accretion Spiral Arms spinning into (suck) or out of (release) the top void!
  const armCount = 4
  const dotsPerArm = 9
  const phaseSpin = p * 22 * dir
  for (let a = 0; a < armCount; a++) {
    const baseAng = (a / armCount) * Math.PI * 2 + phaseSpin
    for (let d = 0; d < dotsPerArm; d++) {
      const frac = d / (dotsPerArm - 1)
      // Animate dots moving inward (suck) or outward (release) along the spiral arm
      const flow = isSucking ? (frac - (p * 14) % 1 + 1) % 1 : (frac + (p * 14) % 1) % 1
      const rFrac = 0.42 + flow * 1.15
      const ang = baseAng + (1 - flow) * 2.1 * dir
      const sx = quantize(mouthX + Math.cos(ang) * diskRx * rFrac, px)
      const sy = quantize(mouthY + Math.sin(ang) * diskRy * rFrac - (1 - flow) * px * 1.2, px)
      const bayer = bayerThreshold(Math.round(sx / px), Math.round(sy / px))
      if (bayer < strength * (0.95 - flow * 0.45)) {
        ctx.fillStyle = flow < 0.35 ? '#ffffff' : (a + d) % 2 === 0 ? '#101012' : '#d8d8da'
        ctx.fillRect(sx, sy, px, px)
      }
    }
  }
}

/**
 * Layer 1 (drawn BEFORE flying chunks): Ground shadow + 3D cube body + open top blackhole singularity & accretion vortex.
 */
function drawCubeBaseAndBlackhole(ctx, pose) {
  if (!pose) return
  const { px, cell, cubeY, cx, leapY, radX, radY, fillThreshold, openT, chargeFlash } = pose

  // Bayer-dithered ground shadow beneath cube
  if (fillThreshold > 0.22) {
    const leapShrink = clamp(1 + leapY / (cell * 12), 0.5, 1)
    const shHalfW = Math.round((radX * 0.9 * leapShrink) / px)
    const shHalfH = Math.max(1, Math.round((radY * 0.22 * leapShrink) / px))
    const shCx = Math.round(cx / px)
    const shCy = Math.round((cubeY + cell * 8.6) / px)
    ctx.fillStyle = 'rgba(16, 16, 18, 0.32)'
    for (let dy = -shHalfH; dy <= shHalfH; dy++) {
      for (let dx = -shHalfW; dx <= shHalfW; dx++) {
        const dist = (dx * dx) / (shHalfW * shHalfW + 0.1) + (dy * dy) / (shHalfH * shHalfH + 0.1)
        if (dist <= 1 && bayerThreshold(shCx + dx, shCy + dy) < (1 - dist * 0.5) * fillThreshold) {
          ctx.fillRect((shCx + dx) * px, (shCy + dy) * px, px, px)
        }
      }
    }
  }

  const baseFaces = [...BODY_FACES, ...(openT > 0.04 ? [CORE_FACE] : [])]
  const drawable = baseFaces
    .map((f) => projectCubeFace(f, pose))
    .filter(Boolean)
    .sort((a, b) => a.avgZ - b.avgZ)

  for (const item of drawable) {
    const [q0, q1, q2, q3] = item.projected
    const opts = {
      px,
      faceLight: item.faceLight,
      faceId: item.face.id,
      fillThreshold,
      isCore: Boolean(item.face.isCore),
      isLid: false,
      chargeFlash,
    }
    rasterizeDitheredTriangle(ctx, q0, q1, q2, [0, 0], [1, 0], [1, 1], opts)
    rasterizeDitheredTriangle(ctx, q0, q2, q3, [0, 0], [1, 1], [0, 1], opts)
  }

  // Spinning Blackhole Event Horizon & Accretion Disk inside the open top!
  drawTopBlackholeVortex(ctx, pose)
}

/**
 * Layer 3 (drawn AFTER flying chunks): Floating top Shulker lid hovering above the blackhole + Forge shockwave ring!
 * Chunks visibly dive UNDER this lifted lid into the top blackhole void (and erupt UP out from under it)!
 */
function drawCubeTopLid(ctx, pose) {
  if (!pose) return
  const { p, px, cx, cy, radAvg, openT, fillThreshold, chargeFlash } = pose

  // Forge Spin & Slam Shockwave Ring!
  if (p >= 0.5 && p <= 0.62) {
    const ringT = clamp((p - 0.5) / 0.12)
    const ringR = radAvg * (1.25 + ringT * 1.9)
    const pts = 20
    for (let k = 0; k < pts; k++) {
      const ang = (k / pts) * Math.PI * 2 + ringT * 4.5
      const rx = quantize(cx + Math.cos(ang) * ringR, px)
      const ry = quantize(cy + Math.sin(ang) * ringR * 0.52, px)
      ctx.fillStyle = k % 2 === 0 ? '#101012' : '#ffffff'
      ctx.fillRect(rx, ry, px * (ringT < 0.5 ? 2 : 1), px)
    }
  }

  // Lifted top Shulker lid floating above the open blackhole mouth
  const lidLift = openT * 1.2
  const lidSpinRad = (openT * 45 * Math.PI) / 180
  const cosL = Math.cos(lidSpinRad)
  const sinL = Math.sin(lidSpinRad)
  const topLidVerts = TOP_LID_VERTS.map(([x, y, z]) => [
    x * cosL + z * sinL,
    y - lidLift,
    -x * sinL + z * cosL,
  ])
  const lidItem = projectCubeFace({ id: 6, normal: [0, -1, 0], verts: topLidVerts, isLid: true }, pose)
  if (!lidItem) return

  const [q0, q1, q2, q3] = lidItem.projected
  const opts = {
    px,
    faceLight: lidItem.faceLight,
    faceId: lidItem.face.id,
    fillThreshold,
    isCore: false,
    isLid: true,
    chargeFlash,
  }
  rasterizeDitheredTriangle(ctx, q0, q1, q2, [0, 0], [1, 0], [1, 1], opts)
  rasterizeDitheredTriangle(ctx, q0, q2, q3, [0, 0], [1, 1], [0, 1], opts)
}

let CHUNK_SPRITE_BANK = null

function getChunkSpriteBank() {
  if (CHUNK_SPRITE_BANK) return CHUNK_SPRITE_BANK
  const bank = { ink: [], mixed: [], card: [] }
  const defs = [
    { group: 'ink', lums: [0.14, 0.2, 0.27, 0.34] },
    { group: 'mixed', lums: [0.28, 0.44, 0.62, 0.78] },
    { group: 'card', lums: [0.68, 0.76, 0.84, 0.92] },
  ]
  for (const { group, lums } of defs) {
    lums.forEach((lumBase, idx) => {
      const c = document.createElement('canvas')
      c.width = 5
      c.height = 5
      const g = c.getContext('2d')
      if (!g) return
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 5; col++) {
          const bayer = bayerThreshold(col + idx, r + idx)
          if ((col === 0 || r === 0 || col === 4 || r === 4) && bayer < 0.85) {
            g.fillStyle = col === 0 || r === 0 ? '#f5f5f5' : '#101012'
            g.fillRect(col, r, 1, 1)
            continue
          }
          let lum = lumBase + (hashWide(idx * 37 + 11, col, r) - 0.5) * 0.22
          if (r === 1) lum += 0.1
          if (r === 3 || col === 3) lum -= 0.14
          const dithered = clamp(lum + (bayer - 0.5) * 0.3, 0, 1)
          const palIdx = Math.min(DITHER_PALETTE.length - 1, Math.floor(dithered * DITHER_PALETTE.length))
          g.fillStyle = DITHER_PALETTE[palIdx]
          g.fillRect(col, r, 1, 1)
        }
      }
      bank[group].push(c)
    })
  }
  CHUNK_SPRITE_BANK = bank
  return bank
}

/**
 * Draws a chunky Bayer-dithered Minecraft stone/ink block chunk (or real cropped pixelated
 * bitmap chunk for images like Hero's anime portrait and isometric terrain canvas).
 */
function drawChunkBlock(ctx, { curX, curY, sizePx, px, tone, seed, imgBuf, u0, v0, uw, vhNorm }) {
  const s = Math.max(px * 2, quantize(sizePx, px))
  const rx = quantize(curX - s * 0.5, px)
  const ry = quantize(curY - s * 0.5, px)

  if (imgBuf?.canvas) {
    const sx = Math.floor(u0 * imgBuf.width)
    const sy = Math.floor(v0 * imgBuf.height)
    const sw = Math.max(2, Math.ceil(uw * imgBuf.width))
    const sh = Math.max(2, Math.ceil(vhNorm * imgBuf.height))
    ctx.drawImage(imgBuf.canvas, sx, sy, sw, sh, rx, ry, s, s)
    return
  }

  const bank = getChunkSpriteBank()
  const list = bank[tone] || bank.mixed
  const sprite = list[Math.abs(seed) % list.length]
  if (sprite) {
    ctx.drawImage(sprite, rx, ry, s, s)
  }
}

function clearPieceMask(piece) {
  const el = piece?.el
  if (!el) return
  piece.lastMaskKey = ''
  if (el.style.maskImage !== '') el.style.maskImage = ''
  if (el.style.WebkitMaskImage !== '') el.style.WebkitMaskImage = ''
  if (el.style.maskSize !== '') el.style.maskSize = ''
  if (el.style.WebkitMaskSize !== '') el.style.WebkitMaskSize = ''
  if (el.style.maskRepeat !== '') el.style.maskRepeat = ''
  if (el.style.WebkitMaskRepeat !== '') el.style.WebkitMaskRepeat = ''
  if (el.style.maskComposite !== '') el.style.maskComposite = ''
  if (el.style.WebkitMaskComposite !== '') el.style.WebkitMaskComposite = ''
}

function clearPiece(piece) {
  const el = piece?.el
  if (!el) return
  clearPieceMask(piece)
  if (el.style.filter !== '') el.style.filter = ''
  if (el.style.opacity !== '') el.style.opacity = ''
  if (el.style.visibility !== '') el.style.visibility = ''
}

function applyBayerDitherOnly(piece, level) {
  const el = piece.el
  const nextFilter = DITHER_FILTERS[level] || ''
  if (el.style.filter !== nextFilter) el.style.filter = nextFilter
  if (el.style.opacity !== '1') el.style.opacity = '1'

  const key = `dither:${level}`
  if (piece.lastMaskKey !== key) {
    piece.lastMaskKey = key
    const maskUrl = BAYER_DITHER_MASKS[level]
    el.style.maskImage = maskUrl
    el.style.WebkitMaskImage = maskUrl
    el.style.maskSize = '16px 16px'
    el.style.WebkitMaskSize = '16px 16px'
    el.style.maskRepeat = 'repeat'
    el.style.WebkitMaskRepeat = 'repeat'
    el.style.maskComposite = ''
    el.style.WebkitMaskComposite = ''
  }
}

function applyChunkDitherMask(piece, cols, rows, maskD, ditherLevel = 4) {
  const el = piece.el
  const key = `chunk:${ditherLevel}:${cols}x${rows}:${maskD}`
  if (piece.lastMaskKey !== key) {
    piece.lastMaskKey = key
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="none"><path fill="#fff" d="${maskD}"/></svg>`
    const chunkUrl = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
    const combined = `${chunkUrl}, ${BAYER_DITHER_MASKS[ditherLevel]}`
    el.style.maskImage = combined
    el.style.WebkitMaskImage = combined
    el.style.maskSize = '100% 100%, 16px 16px'
    el.style.WebkitMaskSize = '100% 100%, 16px 16px'
    el.style.maskRepeat = 'no-repeat, repeat'
    el.style.WebkitMaskRepeat = 'no-repeat, repeat'
    el.style.maskComposite = 'intersect'
    el.style.WebkitMaskComposite = 'source-in'
  }
}

/**
 * Executes the strict 4-Stage End-of-Section Scroll Sequence (and Reverse Build for the next page):
 *
 * Outgoing Page ('pack'):
 * - Stage 0 (0.00..0.08): STOP   — Section is pinned frozen in viewport, 100% crisp.
 * - Stage 1 (0.08..0.22): DITHER — Still frozen; elements step through 4 Bayer 4x4 ordered-dither levels.
 * - Stage 2 (0.22..0.36): CHUNK  — Still frozen; elements fracture into 50%-smaller hovering separated chunks!
 * - Stage 3 (0.36..0.56): SUCK   — Driven by scroll; spinning 3D cube vacuums every hovering chunk inside!
 *
 * Incoming Page ('unpack', held at top: 0 after Forge Action 0.56..0.66):
 * - 0.66..0.80: Open cube blasts small chunks out into separated hovering cloud.
 * - 0.80..0.89: Hovering separated chunks pull together & lock into the Bayer-dithered DOM.
 * - 0.89..0.96: Full page un-dithers smoothly (levels 4 -> 3 -> 2 -> 1).
 * - 0.96..1.00: Crisp settle & release into normal scrolling!
 */
function processChunkedPiece(ctx, { piece, pieceIdx, action, dpr, vw, vh }) {
  const { el, tone, mediaEl } = piece
  const { mode, progress: p, cubeX, cubeY, mouthX: actionMouthX, mouthY: actionMouthY } = action

  // Strict non-overlapping gates
  if (mode === 'pack') {
    if (p <= 0.06) {
      // Stage 0: STOP — completely crisp while held still at end of section
      clearPiece(piece)
      return
    }
    if (p >= 0.48) {
      if (el.style.opacity !== '0') el.style.opacity = '0'
      clearPieceMask(piece)
      if (el.style.filter !== '') el.style.filter = ''
      return
    }
  } else {
    if (p <= 0.56) {
      if (el.style.opacity !== '0') el.style.opacity = '0'
      clearPieceMask(piece)
      if (el.style.filter !== '') el.style.filter = ''
      return
    }
    if (p >= 0.95) {
      clearPiece(piece)
      return
    }
  }

  const rect = el.getBoundingClientRect()
  if (
    rect.width < 10 ||
    rect.height < 10 ||
    rect.bottom < -120 ||
    rect.top > vh + 120 ||
    rect.right < -120 ||
    rect.left > vw + 120
  ) {
    if ((mode === 'pack' && p >= 0.3) || (mode === 'unpack' && p <= 0.87)) {
      if (el.style.opacity !== '0') el.style.opacity = '0'
      clearPieceMask(piece)
    } else {
      clearPiece(piece)
    }
    return
  }

  // Stage 1: PURE BAYER DITHER (outgoing 0.06..0.18, incoming reverse un-dither 0.87..0.95)
  if (mode === 'pack' && p <= 0.18) {
    const ditherT = clamp((p - 0.06) / 0.12)
    const level = Math.min(4, Math.max(1, Math.ceil(ditherT * 4)))
    applyBayerDitherOnly(piece, level)
    return
  }

  if (mode === 'unpack' && p >= 0.87) {
    const unditherT = clamp((p - 0.87) / 0.08)
    const level = Math.max(1, 3 - Math.floor(unditherT * 3))
    applyBayerDitherOnly(piece, level)
    return
  }

  // Lazily cache pixelated offscreen bitmap for Hero portrait & diorama canvas
  if (mediaEl && !piece.imgBuf) {
    piece.imgBuf = buildMediaBuffer(mediaEl)
  }

  const px = Math.max(2, Math.round((vw < 640 ? 2 : 3) * dpr))
  const isBackdrop = rect.width > vw * 0.85
  const cols = isBackdrop
    ? Math.max(14, Math.min(28, Math.round(rect.width / 46)))
    : Math.max(6, Math.min(18, Math.round(rect.width / 22)))
  const rows = isBackdrop
    ? Math.max(5, Math.min(11, Math.round(rect.height / 36)))
    : Math.max(4, Math.min(13, Math.round(rect.height / 20)))
  const cellW = rect.width / cols
  const cellH = rect.height / rows
  const cwNorm = 1 / cols
  const chNorm = 1 / rows
  const pieceCx = rect.left + rect.width * 0.5
  const pieceCy = rect.top + rect.height * 0.5
  const maxDist = Math.hypot(vw * 0.6, vh * 0.65) || 1
  const bhX = actionMouthX ?? cubeX
  const bhY = actionMouthY ?? (cubeY - 52)
  const bufW = vw * dpr
  const bufH = vh * dpr
  const baseSize = clamp(Math.min(cellW, cellH) * 0.72, 7, 16)

  let maskD = ''
  let visibleCells = 0

  if (mode === 'pack') {
    const inChunkStage = p <= 0.3
    const chunkT = clamp((p - 0.18) / 0.12)
    const suckGlobal = clamp((p - 0.3) / 0.18)

    if (inChunkStage) {
      if (el.style.filter !== DITHER_FILTERS[4]) el.style.filter = DITHER_FILTERS[4]
      if (el.style.opacity !== '1') el.style.opacity = '1'
    } else {
      // Stage 3: All DOM cells are now hovering chunks being sucked into the cube
      if (el.style.opacity !== '0') el.style.opacity = '0'
      clearPieceMask(piece)
      if (el.style.filter !== '') el.style.filter = ''
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const homeX = rect.left + (c + 0.5) * cellW
        const homeY = rect.top + (r + 0.5) * cellH
        const seed = hashWide(pieceIdx * 41 + 7, c, r)
        const seed2 = hashWide(pieceIdx * 67 + 13, c, r)
        const distNorm = clamp(Math.hypot(homeX - bhX, homeY - bhY) / maxDist)

        // Compute deterministic separated hover coordinates for this small chunk
        const outDx = homeX - pieceCx
        const outDy = homeY - pieceCy
        const outLen = Math.hypot(outDx, outDy) || 1
        const jitterAng = (seed2 - 0.5) * 1.4
        const sepDirX = (outDx / outLen) * Math.cos(jitterAng) - (outDy / outLen) * Math.sin(jitterAng)
        const sepDirY = (outDx / outLen) * Math.sin(jitterAng) + (outDy / outLen) * Math.cos(jitterAng)
        const sepDist = 14 + seed * 18

        let curXCss
        let curYCss
        let sizeFactor = 1

        if (inChunkStage) {
          // Stage 2 (CHUNK): Gradually crack cell out of dithered DOM and separate outward into hover!
          const detachAt = 0.02 + distNorm * 0.44 + seed * 0.16
          const sepT = clamp((chunkT - detachAt) / 0.36)
          if (sepT <= 0.001) {
            visibleCells++
            maskD += `M${c} ${r}h1.02v1.02h-1.02Z`
            continue
          }
          if (piece.noChunks) continue
          if (piece.imgBuf && !cellHasOpaqueMedia(piece.imgBuf, c * cwNorm, r * chNorm, cwNorm, chNorm)) {
            continue
          }
          const sepEase = 1 - Math.pow(1 - sepT, 2.2)
          curXCss = homeX + sepDirX * sepDist * sepEase
          curYCss = homeY + sepDirY * sepDist * sepEase
        } else {
          // Stage 3 (BLACKHOLE TOP SUCTION): Logarithmic orbital spiral plunging into the open top void!
          if (piece.noChunks) continue
          if (piece.imgBuf && !cellHasOpaqueMedia(piece.imgBuf, c * cwNorm, r * chNorm, cwNorm, chNorm)) {
            continue
          }
          const sepX = homeX + sepDirX * sepDist
          const sepY = homeY + sepDirY * sepDist
          const suckStart = distNorm * 0.34 + seed * 0.14
          const suckT = clamp((suckGlobal - suckStart) / 0.5)
          if (suckT >= 0.96) continue

          // Polar coordinates around the open top blackhole singularity (bhX, bhY)
          const r0 = Math.hypot(sepX - bhX, sepY - bhY)
          const theta0 = Math.atan2(sepY - bhY, sepX - bhX)
          const spiralTurns = (1.05 + seed * 0.8) * Math.PI
          const rCur = r0 * Math.pow(1 - suckT, 1.85)
          const thetaCur = theta0 + spiralTurns * Math.pow(suckT, 1.65)
          // Lift chunks from below UP and OVER the rim so they plunge DOWN into the top opening!
          const belowLift = Math.max(0, sepY - bhY) * 0.32
          const topPlungeArc = -Math.sin(suckT * Math.PI) * (34 + belowLift)
          // Compress vertically into a blackhole accretion ellipse near the event horizon
          const diskSquash = 1 - Math.pow(suckT, 1.4) * 0.45

          curXCss = bhX + Math.cos(thetaCur) * rCur
          curYCss = bhY + Math.sin(thetaCur) * rCur * diskSquash + topPlungeArc
          sizeFactor = 1.0 - Math.pow(suckT, 1.4) * 0.72

          // Pixelated blackhole accretion echo trail behind fast-orbiting chunks!
          if (suckT > 0.22 && suckT < 0.9) {
            for (let tStep = 1; tStep <= 2; tStep++) {
              const tPrev = Math.max(0, suckT - tStep * 0.055)
              const rPrev = r0 * Math.pow(1 - tPrev, 1.85)
              const thPrev = theta0 + spiralTurns * Math.pow(tPrev, 1.65)
              const arcPrev = -Math.sin(tPrev * Math.PI) * (34 + belowLift)
              const sqPrev = 1 - Math.pow(tPrev, 1.4) * 0.45
              const tx = quantize((bhX + Math.cos(thPrev) * rPrev) * dpr, px)
              const ty = quantize((bhY + Math.sin(thPrev) * rPrev * sqPrev + arcPrev) * dpr, px)
              ctx.fillStyle = tStep === 1 ? '#101012' : '#d8d8da'
              ctx.fillRect(tx, ty, px, px)
            }
          }
        }

        const curX = curXCss * dpr
        const curY = curYCss * dpr
        if (curX < -40 || curX > bufW + 40 || curY < -40 || curY > bufH + 40) continue

        drawChunkBlock(ctx, {
          curX,
          curY,
          sizePx: baseSize * sizeFactor * dpr,
          px,
          tone,
          seed: pieceIdx * 97 + r * cols + c,
          imgBuf: piece.imgBuf,
          u0: c * cwNorm,
          v0: r * chNorm,
          uw: cwNorm,
          vhNorm: chNorm,
        })
      }
    }

    if (inChunkStage) {
      if (visibleCells === 0) {
        if (el.style.opacity !== '0') el.style.opacity = '0'
        clearPieceMask(piece)
      } else if (visibleCells === cols * rows) {
        applyBayerDitherOnly(piece, 4)
      } else {
        applyChunkDitherMask(piece, cols, rows, maskD)
      }
    }
  } else {
    // Progressive Chunk-by-Chunk Formation (0.56..0.87):
    // Each chunk erupts UP & spirals OUT from the open top blackhole -> hovers separated ->
    // snaps straight into its exact grid cell -> IMMEDIATELY reveals that real DOM square!
    const formGlobal = clamp((p - 0.56) / 0.31)

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const homeX = rect.left + (c + 0.5) * cellW
        const homeY = rect.top + (r + 0.5) * cellH
        const seed = hashWide(pieceIdx * 53 + 19, c, r)
        const seed2 = hashWide(pieceIdx * 79 + 29, c, r)
        const distNorm = clamp(Math.hypot(homeX - bhX, homeY - bhY) / maxDist)

        // Staggered wave: nearest chunks land & build DOM first, outer chunks build progressively!
        const launchAt = distNorm * 0.38 + seed * 0.2
        const flightT = clamp((formGlobal - launchAt) / 0.4)

        if (flightT >= 0.96) {
          // Chunk has locked into place — reveal this exact square cell on the incoming element!
          visibleCells++
          maskD += `M${c} ${r}h1.02v1.02h-1.02Z`
          continue
        }

        if (flightT <= 0.015 || piece.noChunks) continue
        if (piece.imgBuf && !cellHasOpaqueMedia(piece.imgBuf, c * cwNorm, r * chNorm, cwNorm, chNorm)) {
          continue
        }

        const outDx = homeX - pieceCx
        const outDy = homeY - pieceCy
        const outLen = Math.hypot(outDx, outDy) || 1
        const jitterAng = (seed2 - 0.5) * 1.4
        const sepDirX = (outDx / outLen) * Math.cos(jitterAng) - (outDy / outLen) * Math.sin(jitterAng)
        const sepDirY = (outDx / outLen) * Math.sin(jitterAng) + (outDy / outLen) * Math.cos(jitterAng)
        const sepDist = 14 + seed * 18
        const sepX = homeX + sepDirX * sepDist
        const sepY = homeY + sepDirY * sepDist

        let curXCss
        let curYCss
        let sizeFactor = 1

        if (flightT < 0.68) {
          // Phase 1: Erupt UP & spiral OUT from the open top blackhole to separated hover spot
          const blastT = clamp(flightT / 0.68)
          const rev = 1 - blastT
          const r0 = Math.hypot(sepX - bhX, sepY - bhY)
          const theta0 = Math.atan2(sepY - bhY, sepX - bhX)
          const spiralTurns = (1.05 + seed * 0.75) * Math.PI
          const rCur = r0 * (1 - Math.pow(rev, 1.85))
          const thetaCur = theta0 - spiralTurns * Math.pow(rev, 1.65)
          const belowLift = Math.max(0, sepY - bhY) * 0.28
          const topFountainArc = -Math.sin(blastT * Math.PI) * (42 + belowLift)
          const diskSquash = 1 - Math.pow(rev, 1.4) * 0.45

          curXCss = bhX + Math.cos(thetaCur) * rCur
          curYCss = bhY + Math.sin(thetaCur) * rCur * diskSquash + topFountainArc
          sizeFactor = 0.28 + (1 - Math.pow(rev, 1.4)) * 0.72

          // Pixelated eruption trail sparks shooting up from the open top!
          if (blastT > 0.08 && blastT < 0.78) {
            for (let tStep = 1; tStep <= 2; tStep++) {
              const bPrev = Math.max(0.01, blastT - tStep * 0.055)
              const revP = 1 - bPrev
              const rP = r0 * (1 - Math.pow(revP, 1.85))
              const thP = theta0 - spiralTurns * Math.pow(revP, 1.65)
              const arcP = -Math.sin(bPrev * Math.PI) * (42 + belowLift)
              const sqP = 1 - Math.pow(revP, 1.4) * 0.45
              const tx = quantize((bhX + Math.cos(thP) * rP) * dpr, px)
              const ty = quantize((bhY + Math.sin(thP) * rP * sqP + arcP) * dpr, px)
              ctx.fillStyle = tStep === 1 ? '#ffffff' : '#101012'
              ctx.fillRect(tx, ty, px, px)
            }
          }
        } else {
          // Phase 2: Pull smoothly from separated hover straight into its exact DOM grid cell!
          const joinT = clamp((flightT - 0.68) / 0.28)
          const joinEase = joinT * joinT
          curXCss = sepX + (homeX - sepX) * joinEase
          curYCss = sepY + (homeY - sepY) * joinEase
        }

        const curX = curXCss * dpr
        const curY = curYCss * dpr
        if (curX < -40 || curX > bufW + 40 || curY < -40 || curY > bufH + 40) continue

        drawChunkBlock(ctx, {
          curX,
          curY,
          sizePx: baseSize * sizeFactor * dpr,
          px,
          tone,
          seed: pieceIdx * 113 + r * cols + c,
          imgBuf: piece.imgBuf,
          u0: c * cwNorm,
          v0: r * chNorm,
          uw: cwNorm,
          vhNorm: chNorm,
        })
      }
    }

    if (visibleCells === 0) {
      if (el.style.opacity !== '0') el.style.opacity = '0'
      clearPieceMask(piece)
      if (el.style.filter !== '') el.style.filter = ''
    } else if (visibleCells === cols * rows) {
      applyBayerDitherOnly(piece, 3)
    } else {
      if (el.style.filter !== DITHER_FILTERS[3]) el.style.filter = DITHER_FILTERS[3]
      if (el.style.opacity !== '1') el.style.opacity = '1'
      applyChunkDitherMask(piece, cols, rows, maskD, 3)
    }
  }
}

function isInCubePocket(x, cell, cubePocket) {
  if (!cubePocket) return false
  const center = x + cell * 0.5
  return Math.abs(center - cubePocket.x) < cubePocket.halfW
}

function drawObsidianStoneSeam(ctx, { width, cell, anchorY, progress, navJumping, index, reducedMotion, cubePocket }) {
  const cols = Math.ceil(width / cell)
  const p = reducedMotion ? 0.45 : progress
  const wave = Math.sin(p * Math.PI)
  const erodeFactor = reducedMotion ? 0.1 : clamp((p - 0.35) / 0.65)
  const bevelH = Math.max(2, Math.round(cell * 0.2))
  const seamUpY = Math.ceil(anchorY)
  const seamDownY = Math.floor(anchorY)

  for (let c = 0; c < cols; c++) {
    const x = c * cell
    const inPocket = isInCubePocket(x, cell, cubePocket)
    const hUp = plateauHeight(index, c, 4)
    const hDown = plateauHeight(index + 13, c, 3)
    const jitter = hashWide(index + 31, c, 3)

    const upSteps = inPocket ? 1 : 1 + Math.round((hUp * 0.7 + wave * 0.3) * 4)
    const downSteps = inPocket ? 1 : 1 + Math.round((hDown * 0.75 + wave * 0.25) * 3)

    for (let r = 0; r < upSteps; r++) {
      if (erodeFactor > 0.1 && r >= upSteps - 1 && jitter < erodeFactor * 0.85) continue
      const y = seamUpY - (r + 1) * cell
      ctx.fillStyle = r === upSteps - 1 ? '#eaeaea' : r === 0 ? '#c0bfbd' : '#d7d6d5'
      ctx.fillRect(x, y, cell, cell + (r === 0 ? 1 : 0))
      if (r === upSteps - 1) {
        ctx.fillStyle = '#f8f8f8'
        ctx.fillRect(x, y, cell, bevelH)
      }
    }

    for (let r = 0; r < downSteps; r++) {
      if (erodeFactor > 0.1 && r >= downSteps - 1 && jitter < erodeFactor * 0.75) continue
      const y = seamDownY + r * cell
      ctx.fillStyle = r === 0 ? '#0a0a0a' : r === 1 ? '#141414' : '#262626'
      ctx.fillRect(x, y, cell, cell)
      if (r === downSteps - 1 && hDown > 0.52 && !inPocket) {
        ctx.fillStyle = '#3f3f46'
        ctx.fillRect(x, y + cell - bevelH, cell, bevelH)
      }
    }
  }
}

function drawBedrockDockSeam(ctx, { width, cell, anchorY, progress, navJumping, index, upward, reducedMotion, cubePocket }) {
  const cols = Math.ceil(width / cell)
  const p = reducedMotion ? 0.5 : progress
  const active = reducedMotion ? 0.85 : Math.sin(p * Math.PI)
  const bevelH = Math.max(2, Math.round(cell * 0.2))
  const seamBaseY = quantize(anchorY, 1)

  for (let c = 0; c < cols; c++) {
    const x = c * cell
    if (isInCubePocket(x, cell, cubePocket)) continue
    const normX = c / Math.max(1, cols - 1)
    const sweepPos = upward ? p : 1 - p
    const waveGain = clamp(1 - Math.abs(normX - sweepPos) * 1.45)
    const plateau = plateauHeight(index, c, 4)
    const jitter = hashWide(index + 23, c, upward ? 4 : 6)

    if (!reducedMotion && jitter > 0.82 && waveGain < 0.35) continue

    const steps = navJumping
      ? (plateau > 0.55 ? 2 : 1)
      : Math.max(1, Math.round((plateau * 0.65 + waveGain * 0.35) * 4 * (0.45 + active * 0.55)))

    for (let r = 0; r < steps; r++) {
      const y = upward ? seamBaseY - (r + 1) * cell : seamBaseY + r * cell
      ctx.fillStyle =
        r === 0 && plateau > 0.45
          ? '#141414'
          : r === steps - 1
            ? '#eaeaea'
            : jitter > 0.5
              ? '#808080'
              : '#c0bfbd'
      ctx.fillRect(x, y, cell, cell)
      if (r === steps - 1) {
        ctx.fillStyle = '#f8f8f8'
        ctx.fillRect(x, y, cell, bevelH)
      }
    }
  }
}

function drawChalkTerraceSeam(ctx, { width, cell, anchorY, progress, navJumping, index, reducedMotion, cubePocket }) {
  const cols = Math.ceil(width / cell)
  const p = reducedMotion ? 0.5 : progress
  const visibility = reducedMotion ? 0.8 : Math.sin(p * Math.PI)
  if (visibility <= 0.05) return

  const bevelH = Math.max(2, Math.round(cell * 0.2))
  const seamBaseY = quantize(anchorY, 1)

  for (let c = 0; c < cols; c++) {
    const x = c * cell
    if (isInCubePocket(x, cell, cubePocket)) continue
    const plateauUp = plateauHeight(index, c, 5)
    const plateauDown = plateauHeight(index + 17, c, 3)
    const jitter = hashWide(index + 41, c, 9)

    if (plateauUp * 0.7 + visibility * 0.3 <= 0.32) continue

    const stepsUp = Math.round(plateauUp * 3.5 * visibility)
    const stepsDown = Math.round(plateauDown * 2.5 * visibility)

    ctx.fillStyle = jitter > 0.7 ? '#141414' : '#c0bfbd'
    ctx.fillRect(x, seamBaseY, cell, cell)
    if (jitter <= 0.7) {
      ctx.fillStyle = '#f8f8f8'
      ctx.fillRect(x, seamBaseY, cell, bevelH)
    }

    for (let r = 1; r <= stepsUp; r++) {
      const y = seamBaseY - r * cell
      ctx.fillStyle = r === stepsUp ? '#eaeaea' : '#d7d6d5'
      ctx.fillRect(x, y, cell, cell)
      if (r === stepsUp) {
        ctx.fillStyle = '#f8f8f8'
        ctx.fillRect(x, y, cell, bevelH)
      }
    }

    if (!navJumping) {
      for (let r = 1; r <= stepsDown; r++) {
        const y = seamBaseY + r * cell
        ctx.fillStyle = r === stepsDown && jitter > 0.65 ? '#262626' : '#808080'
        ctx.fillRect(x, y, cell, cell)
      }
    }
  }
}

/**
 * Full 3-Act Minecraft Chunk-Suction Scroll Transition:
 * - Act 1 (p: 0.02..0.42): Every real DOM element pixelates and gets literally chunk-eaten via
 *   live SVG <mask> cells while each detached chunk (including cropped bitmap chunks of images)
 *   spirals rapidly into the spinning 3D Bayer-dithered Minecraft stone-brick cube.
 * - Act 2 (p: 0.42..0.58): Outgoing page is 100% absorbed; Incoming page stays 100% hidden while
 *   the 3D cube squashes, white-dither charges, leaps into a 360-deg forge spin, and slams open!
 * - Act 3 (p: 0.58..0.93): Only AFTER the forge action does the cube blast chunks onto the next
 *   page's exact grid cells, building every incoming element block-by-block until crisp!
 */
export default function VoxelSectionTransitions({ shaderEngineRef = null, paused = false }) {
  const canvasRef = useRef(null)
  const lenisRef = useLenis()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let reducedMotion = Boolean(motionQuery?.matches)
    let rafId = null
    let navJumpUntil = 0
    let navJumpTimer = null
    let wasClean = false
    let seamNodes = []
    let stageBySection = {}
    let piecesBySection = {}

    const refreshDOMRefs = () => {
      seamNodes = Array.from(document.querySelectorAll('[data-voxel-seam]'))
      const stages = {}
      const map = {}
      SECTION_KEYS.forEach((key) => {
        stages[key] = document.querySelector(`[data-mc-stage="${key}"]`)
        map[key] = Array.from(document.querySelectorAll(`[data-mc-piece="${key}"]`)).map((el) => ({
          el,
          tone: inferPieceTone(el),
          mediaEl:
            el.getAttribute('data-mc-canvas') === 'true'
              ? el
              : el.querySelector('img.hero-char-img'),
          noChunks: el.getAttribute('data-mc-no-chunks') === 'true',
          imgBuf: null,
          lastMaskKey: '',
        }))
      })
      stageBySection = stages
      piecesBySection = map
    }

    const resetAllStages = () => {
      SECTION_KEYS.forEach((key) => {
        const stageEl = stageBySection[key]
        if (stageEl && stageEl.style.transform !== '') {
          stageEl.style.transform = ''
        }
      })
    }

    const resetAllPieces = () => {
      resetAllStages()
      SECTION_KEYS.forEach((key) => {
        ;(piecesBySection[key] || []).forEach((piece) => clearPiece(piece))
      })
    }

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(window.innerWidth * dpr))
      const h = Math.max(1, Math.round(window.innerHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.imageSmoothingEnabled = false
    }

    const renderFrame = () => {
      rafId = null
      if (paused) return

      if (!seamNodes.length) refreshDOMRefs()

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const vw = window.innerWidth || 1
      const vh = window.innerHeight || 1
      const bufW = canvas.width
      const bufH = canvas.height
      const cell = Math.max(6, Math.round((vw < 640 ? 8 : 10) * dpr))
      const navJumping = performance.now() < navJumpUntil

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)
      const scrollProgress = clamp(window.scrollY / maxScroll)
      let peakProximity = 0
      const visibleSeams = []

      let focalCube = null
      const activeSectionAction = {}
      const stageHold = {}

      for (const el of seamNodes) {
        const key = el.getAttribute('data-voxel-seam')
        const cfg = SEAM_CONFIG[key]
        if (!cfg) continue

        const rect = el.getBoundingClientRect()
        const totalTravel = vh + rect.height
        const traveled = vh - rect.top
        const remaining = rect.bottom
        const p = clamp(traveled / totalTravel, 0, 1)
        const proximity = Math.sin(p * Math.PI)

        const cubeX = vw * 0.5
        const cubeY = vh * 0.5

        if (!reducedMotion && !navJumping && p > 0.002 && p < 0.998) {
          // Stage 0..3 (0.00..0.48): HOLD outgoing page STOPPED at the exact end of the section!
          if (p < 0.48) {
            const existing = stageHold[cfg.prev]
            if (!existing || proximity >= existing.priority) {
              stageHold[cfg.prev] = { dy: traveled, priority: proximity + 1 }
            }
          }

          // Chunk-by-Chunk Formation (0.56..0.996): HOLD incoming page STOPPED at top: 0 while cube builds it!
          if (p > 0.56 && p < 0.996 && remaining > 0.5) {
            const existing = stageHold[cfg.next]
            if (!existing || proximity >= existing.priority) {
              stageHold[cfg.next] = { dy: -remaining, priority: proximity + 1 }
            }
          }

          const prevPriority = p <= 0.52 ? 1 + proximity : proximity
          const existingPrev = activeSectionAction[cfg.prev]
          if (!existingPrev || prevPriority > existingPrev.priority) {
            activeSectionAction[cfg.prev] = {
              mode: 'pack',
              progress: p,
              cubeX,
              cubeY,
              priority: prevPriority,
            }
          }

          const nextPriority = p >= 0.48 ? 1 + proximity : proximity
          const existingNext = activeSectionAction[cfg.next]
          if (!existingNext || nextPriority > existingNext.priority) {
            activeSectionAction[cfg.next] = {
              mode: 'unpack',
              progress: p,
              cubeX,
              cubeY,
              priority: nextPriority,
            }
          }

          if (!focalCube || proximity > focalCube.proximity) {
            focalCube = { cfg, cubeX, cubeY, progress: p, proximity }
          }

          // Seam stays tucked along the bottom edge during Stage 0 (STOP) & Stage 1 (DITHER),
          // glides through center parted around the cube during Stages 2/3/Forge, then exits top.
          const seamAnchorY =
            p <= 0.18
              ? vh - 6
              : p >= 0.78
                ? 6
                : (vh - 12) * (1 - clamp((p - 0.18) / 0.6)) + 6
          peakProximity = Math.max(peakProximity, proximity)
          visibleSeams.push({ cfg, anchorY: seamAnchorY * dpr, seamProgress: p })
        }
      }

      if (!reducedMotion) {
        shaderEngineRef?.current?.setScrollTelemetry({
          progress: scrollProgress,
          boundaryProximity: peakProximity,
        })
      }

      if (reducedMotion || navJumping) {
        resetAllPieces()
      } else {
        // Apply Stage 0 STOP / Reverse Build holds BEFORE reading piece bounding rects!
        SECTION_KEYS.forEach((key) => {
          const stageEl = stageBySection[key]
          if (!stageEl) return
          const hold = stageHold[key]
          const nextTransform = hold ? `translate3d(0, ${hold.dy.toFixed(2)}px, 0)` : ''
          if (stageEl.style.transform !== nextTransform) {
            stageEl.style.transform = nextTransform
          }
        })
      }

      if (!visibleSeams.length && !focalCube && Object.keys(activeSectionAction).length === 0) {
        resetAllPieces()
        if (!wasClean) {
          ctx.clearRect(0, 0, bufW, bufH)
          wasClean = true
        }
        return
      }

      ctx.clearRect(0, 0, bufW, bufH)
      ctx.imageSmoothingEnabled = false
      wasClean = false

      // 1. Chiseled Chunk-Strata Seams (cleanly parted around the 3D cube)
      for (const { cfg, anchorY, seamProgress } of visibleSeams) {
        const isFocalSeam = focalCube && focalCube.cfg.index === cfg.index && !reducedMotion && !navJumping
        const cubePocket = isFocalSeam
          ? { x: focalCube.cubeX * dpr, halfW: Math.round(cell * 12 * Math.sin(focalCube.progress * Math.PI)) }
          : null

        const params = {
          width: bufW,
          cell,
          anchorY,
          progress: seamProgress,
          navJumping,
          index: cfg.index,
          reducedMotion,
          cubePocket,
        }

        if (cfg.mode === 'obsidian-stone') {
          drawObsidianStoneSeam(ctx, params)
        } else if (cfg.mode === 'upward-bedrock' || cfg.mode === 'downward-bedrock') {
          drawBedrockDockSeam(ctx, { ...params, upward: cfg.mode === 'upward-bedrock' })
        } else {
          drawChalkTerraceSeam(ctx, params)
        }
      }

      // Compute the focal 3D cube pose & exact top blackhole mouth once so cube base, chunks & lid align pixel-for-pixel
      const focalPose =
        focalCube && !reducedMotion && !navJumping
          ? computeCubePose({
              cubeX: focalCube.cubeX * dpr,
              cubeY: focalCube.cubeY * dpr,
              cell,
              progress: focalCube.progress,
              dpr,
            })
          : null

      // 2. Cube Base + Pitch-Black Open Top Event Horizon & Accretion Vortex (behind chunks diving into the top!)
      if (focalPose) {
        drawCubeBaseAndBlackhole(ctx, focalPose)
      }

      // 3. Real DOM Dithering/Chunk-Biting + Logarithmic Blackhole Spiral Chunks diving into / erupting out of TOP!
      if (!reducedMotion && !navJumping) {
        SECTION_KEYS.forEach((key, secIdx) => {
          const pieces = piecesBySection[key] || []
          const action = activeSectionAction[key]
          if (!action) {
            pieces.forEach((piece) => clearPiece(piece))
            return
          }
          const enrichedAction = focalPose
            ? { ...action, mouthX: focalPose.mouthXCss, mouthY: focalPose.mouthYCss }
            : action
          pieces.forEach((piece, idx) => {
            processChunkedPiece(ctx, {
              piece,
              pieceIdx: secIdx * 23 + idx,
              action: enrichedAction,
              dpr,
              vw,
              vh,
            })
          })
        })
      }

      // 4. Floating Lifted Top Shulker Lid + Forge Shockwave Ring on top (chunks visibly dive UNDER lid into the top blackhole!)
      if (focalPose) {
        drawCubeTopLid(ctx, focalPose)
      }
    }

    const scheduleRender = () => {
      if (paused || rafId !== null) return
      rafId = requestAnimationFrame(renderFrame)
    }

    const handleScroll = () => {
      scheduleRender()
    }

    const handleNavJump = (e) => {
      const durationMs = e?.detail?.durationMs ?? 1250
      navJumpUntil = performance.now() + durationMs
      if (navJumpTimer) clearTimeout(navJumpTimer)
      navJumpTimer = setTimeout(() => {
        navJumpUntil = 0
        scheduleRender()
      }, durationMs + 40)
      scheduleRender()
    }

    const handleResize = () => {
      resizeCanvas()
      refreshDOMRefs()
      scheduleRender()
    }

    const handleMotionChange = (e) => {
      reducedMotion = e.matches
      scheduleRender()
    }

    resizeCanvas()
    refreshDOMRefs()
    if (!paused) scheduleRender()

    const lenis = lenisRef?.current
    lenis?.on('scroll', handleScroll)
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleResize)
    window.addEventListener('voxel:nav-jump', handleNavJump)
    motionQuery?.addEventListener?.('change', handleMotionChange)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      if (navJumpTimer) clearTimeout(navJumpTimer)
      lenis?.off('scroll', handleScroll)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('voxel:nav-jump', handleNavJump)
      motionQuery?.removeEventListener?.('change', handleMotionChange)
      resetAllPieces()
    }
  }, [lenisRef, paused, shaderEngineRef])

  return (
    <>
      {/* Inline SVG pixelation filters (tuned to 50% finer chunk scale while preserving thin text & borders) */}
      <svg
        width="0"
        height="0"
        style={{ position: 'fixed', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <defs>
          <filter id="mc-pix-1" x="-2%" y="-2%" width="104%" height="104%">
            <feGaussianBlur stdDeviation="0.9" result="src" />
            <feFlood x="1" y="1" width="2" height="2" />
            <feComposite width="4" height="4" />
            <feTile result="tile" />
            <feComposite in="src" in2="tile" operator="in" />
            <feMorphology operator="dilate" radius="1" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="1.8" intercept="0" />
            </feComponentTransfer>
          </filter>
          <filter id="mc-pix-2" x="-3%" y="-3%" width="106%" height="106%">
            <feGaussianBlur stdDeviation="1.4" result="src" />
            <feFlood x="2" y="2" width="2" height="2" />
            <feComposite width="7" height="7" />
            <feTile result="tile" />
            <feComposite in="src" in2="tile" operator="in" />
            <feMorphology operator="dilate" radius="3" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="2.1" intercept="0" />
            </feComponentTransfer>
          </filter>
          <filter id="mc-pix-3" x="-4%" y="-4%" width="108%" height="108%">
            <feGaussianBlur stdDeviation="2.0" result="src" />
            <feFlood x="4" y="4" width="2" height="2" />
            <feComposite width="10" height="10" />
            <feTile result="tile" />
            <feComposite in="src" in2="tile" operator="in" />
            <feMorphology operator="dilate" radius="4" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="2.4" intercept="0" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-screen h-screen pointer-events-none z-[110] [image-rendering:pixelated]"
        aria-hidden="true"
      />
    </>
  )
}
