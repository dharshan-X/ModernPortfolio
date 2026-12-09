import {
  VOXEL_PALETTE,
  LEFT_HILL_BLOCKS,
  LEFT_HILL_TUFTS,
  LEFT_HILL_MOBS,
  RIGHT_HILL_BLOCKS,
  RIGHT_HILL_TUFTS,
  RIGHT_HILL_MOBS,
  MOB_FILES,
} from './voxelSceneConfig'

export class HeroVoxelScene {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.sprites = {}
    this.destroyed = false
    this.dpr = 1
    this.w = 0
    this.h = 0

    this.handleResize = this.handleResize.bind(this)
  }

  start() {
    window.addEventListener('resize', this.handleResize)
    this.resize()
    this.render()
    this.loadSprites()
  }

  destroy() {
    this.destroyed = true
    window.removeEventListener('resize', this.handleResize)
  }

  handleResize() {
    this.resize()
    this.render()
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = this.canvas.getBoundingClientRect()
    this.w = Math.max(1, Math.floor(rect.width))
    this.h = Math.max(1, Math.floor(rect.height))

    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.ctx.imageSmoothingEnabled = false
  }

  loadSprites() {
    Object.entries(MOB_FILES).forEach(([key, src]) => {
      const img = new Image()
      img.onload = () => {
        if (this.destroyed) return
        this.sprites[key] = toMonochromeSprite(img)
        this.render()
      }
      img.src = src
    })
  }

  render() {
    const ctx = this.ctx
    ctx.clearRect(0, 0, this.w, this.h)

    // Hide flanking hills on narrow screens where DHARSHAN spans the full width
    if (this.w < 700) return

    const unit = clamp(Math.min(this.w * 0.022, this.h * 0.076), 20, 38)
    const halfW = unit
    const halfH = unit * 0.5
    const blockH = unit * 1.08

    // Anchor both hills right into the left/right viewport borders so terrain emerges out of the edges
    const leftOriginX = Math.round(halfW * 0.75)
    const leftOriginY = Math.round(this.h - 4.4 * halfH - blockH)

    const rightOriginX = Math.round(this.w - halfW * 0.75)
    const rightOriginY = Math.round(this.h - 4.4 * halfH - blockH)

    this.renderDiorama({
      originX: leftOriginX,
      originY: leftOriginY,
      halfW,
      halfH,
      blockH,
      blocks: LEFT_HILL_BLOCKS,
      tufts: LEFT_HILL_TUFTS,
      mobs: LEFT_HILL_MOBS,
    })

    this.renderDiorama({
      originX: rightOriginX,
      originY: rightOriginY,
      halfW,
      halfH,
      blockH,
      blocks: RIGHT_HILL_BLOCKS,
      tufts: RIGHT_HILL_TUFTS,
      mobs: RIGHT_HILL_MOBS,
    })
  }

  renderDiorama({ originX, originY, halfW, halfH, blockH, blocks, tufts, mobs }) {
    const ctx = this.ctx
    const occupied = new Set(blocks.map(([gx, gy, gz]) => `${gx},${gy},${gz}`))
    const items = []

    for (const [gx, gy, gz, mat] of blocks) {
      items.push({
        type: 'block',
        gx,
        gy,
        gz,
        mat,
        depth: gx + gy,
        order: gz * 10,
      })
    }

    for (const [gx, gy, gz] of tufts) {
      items.push({
        type: 'tuft',
        gx,
        gy,
        gz,
        depth: gx + gy,
        order: gz * 10 + 4,
      })
    }

    for (const mob of mobs) {
      items.push({
        type: 'mob',
        ...mob,
        depth: mob.gx + mob.gy,
        order: mob.gz * 10 + 6,
      })
    }

    items.sort((a, b) => a.depth - b.depth || a.order - b.order)

    for (const item of items) {
      const cx = originX + (item.gx - item.gy) * halfW
      const cy = originY + (item.gx + item.gy) * halfH - item.gz * blockH

      if (item.type === 'block') {
        const hasAbove = occupied.has(`${item.gx},${item.gy},${item.gz + 1}`)
        const hasBackLeft = occupied.has(`${item.gx},${item.gy - 1},${item.gz + 1}`)
        const hasBackRight = occupied.has(`${item.gx - 1},${item.gy},${item.gz + 1}`)
        drawIsoBlock(ctx, cx, cy, halfW, halfH, blockH, item.mat, item.gx, item.gy, item.gz, {
          hasAbove,
          hasBackLeft,
          hasBackRight,
        })
      } else if (item.type === 'tuft') {
        drawGrassTuft(ctx, cx, cy, halfW, halfH)
      } else if (item.type === 'mob') {
        this.drawMob(item, cx, cy, blockH, halfW, halfH)
      }
    }
  }

  drawMob(mob, cx, cy, blockH, halfW, halfH) {
    const sprite = this.sprites[mob.key]
    if (!sprite) return

    const ctx = this.ctx
    const targetH = blockH * mob.heightMul
    const targetW = (sprite.width / sprite.height) * targetH
    const anchorX = cx + mob.offsetX * halfW
    const anchorY = cy + mob.offsetY * halfH

    // Isometric contact shadow on top of the standing block
    ctx.save()
    ctx.fillStyle = VOXEL_PALETTE.spriteShadow
    ctx.beginPath()
    ctx.ellipse(anchorX, anchorY - 1, targetW * 0.28, halfH * 0.34, 0, 0, Math.PI * 2)
    ctx.fill()

    const drawX = anchorX - targetW / 2
    const drawY = anchorY - targetH

    // Fill Pig's transparent eye-white cutouts so the #e6e6e6 sky does not bleed through
    if (mob.key === 'pig') {
      ctx.fillStyle = '#e8e8e8'
      ctx.fillRect(drawX + targetW * 0.11, drawY + targetH * 0.42, targetW * 0.18, targetH * 0.12)
      ctx.fillRect(drawX + targetW * 0.46, drawY + targetH * 0.42, targetW * 0.20, targetH * 0.12)
    }

    // Subtle edge shadow keeps light monochrome sprites crisp against #e6e6e6 sky
    ctx.shadowColor = 'rgba(0, 0, 0, 0.18)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 1
    ctx.drawImage(sprite, drawX, drawY, targetW, targetH)
    ctx.restore()
  }
}

function drawIsoBlock(ctx, cx, cy, u, v, h, mat, gx, gy, gz, neighbors) {
  const top = [cx, cy - v]
  const right = [cx + u, cy]
  const bottom = [cx, cy + v]
  const left = [cx - u, cy]
  const rightDown = [cx + u, cy + h]
  const bottomDown = [cx, cy + v + h]
  const leftDown = [cx - u, cy + h]

  // Top face
  const topColor =
    mat === 'cave'
      ? VOXEL_PALETTE.caveTop
      : mat === 'stone'
        ? VOXEL_PALETTE.stoneTop
        : VOXEL_PALETTE.grassTopBase

  fillPoly(ctx, [top, right, bottom, left], topColor)

  if (mat === 'grass' || mat === 'stone') {
    drawTopPixelDetail(ctx, top, right, bottom, left, gx, gy, gz, mat)
  }

  // Ambient occlusion strip where taller neighbors cast onto this top face
  if (!neighbors.hasAbove) {
    ctx.fillStyle = VOXEL_PALETTE.ambientOcclusion
    if (neighbors.hasBackLeft) {
      const aoR = lerpPt(top, right, 0.24)
      const aoL = lerpPt(left, bottom, 0.24)
      fillPoly(ctx, [top, aoR, aoL, left], VOXEL_PALETTE.ambientOcclusion)
    }
    if (neighbors.hasBackRight) {
      const aoL = lerpPt(top, left, 0.24)
      const aoR = lerpPt(right, bottom, 0.24)
      fillPoly(ctx, [top, right, aoR, aoL], VOXEL_PALETTE.ambientOcclusion)
    }
  }

  // Left lit face
  const leftColor =
    mat === 'cave'
      ? VOXEL_PALETTE.caveLeft
      : mat === 'stone'
        ? VOXEL_PALETTE.stoneLeft
        : VOXEL_PALETTE.dirtLeftBase
  fillPoly(ctx, [left, bottom, bottomDown, leftDown], leftColor)
  drawSidePixelDetail(ctx, left, bottom, bottomDown, leftDown, gx, gy, gz, mat, 'left')

  // Right shadowed face
  const rightColor =
    mat === 'cave'
      ? VOXEL_PALETTE.caveRight
      : mat === 'stone'
        ? VOXEL_PALETTE.stoneRight
        : VOXEL_PALETTE.dirtRightBase
  fillPoly(ctx, [bottom, right, rightDown, bottomDown], rightColor)
  drawSidePixelDetail(ctx, bottom, right, rightDown, bottomDown, gx, gy, gz, mat, 'right')

  // Crisp front-top ridge highlight for flat-3D clarity
  if (mat !== 'cave') {
    ctx.strokeStyle = mat === 'stone' ? '#bdbdbd' : VOXEL_PALETTE.grassRidge
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(left[0], left[1])
    ctx.lineTo(bottom[0], bottom[1])
    ctx.lineTo(right[0], right[1])
    ctx.stroke()
  }
}

function drawTopPixelDetail(ctx, top, right, bottom, left, gx, gy, gz, mat) {
  const cols = 4
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      const h = cellHash(gx * 13 + c, gy * 17 + r, gz * 7)
      if (h % 3 !== 0) continue

      const u0 = c / cols
      const u1 = (c + 1) / cols
      const v0 = r / cols
      const v1 = (r + 1) / cols

      const p0 = bilerp(top, right, bottom, left, u0, v0)
      const p1 = bilerp(top, right, bottom, left, u1, v0)
      const p2 = bilerp(top, right, bottom, left, u1, v1)
      const p3 = bilerp(top, right, bottom, left, u0, v1)

      const shade =
        mat === 'stone'
          ? h % 2 === 0
            ? '#ababab'
            : '#8c8c8c'
          : h % 2 === 0
            ? VOXEL_PALETTE.grassTopLight
            : VOXEL_PALETTE.grassTopDark
      fillPoly(ctx, [p0, p1, p2, p3], shade)
    }
  }
}

function drawSidePixelDetail(ctx, tl, tr, br, bl, gx, gy, gz, mat, side) {
  if (mat === 'cave') return

  const cols = 4
  const rows = 4

  // Subtle Minecraft pixel blocks on dirt/stone sides
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = cellHash(gx * 11 + c, gy * 19 + r, gz * 23 + (side === 'left' ? 1 : 2))
      if (h % 4 !== 0) continue

      const u0 = c / cols
      const u1 = (c + 1) / cols
      const v0 = r / rows
      const v1 = (r + 1) / rows

      const p0 = bilerp(tl, tr, br, bl, u0, v0)
      const p1 = bilerp(tl, tr, br, bl, u1, v0)
      const p2 = bilerp(tl, tr, br, bl, u1, v1)
      const p3 = bilerp(tl, tr, br, bl, u0, v1)

      const shade =
        side === 'left'
          ? h % 2 === 0
            ? VOXEL_PALETTE.dirtLeftLight
            : VOXEL_PALETTE.dirtLeftDark
          : h % 2 === 0
            ? VOXEL_PALETTE.dirtRightLight
            : VOXEL_PALETTE.dirtRightDark
      fillPoly(ctx, [p0, p1, p2, p3], shade)
    }
  }

  // Stepped grassy overhang lip along top edge of grass blocks
  if (mat === 'grass') {
    const lipColor = side === 'left' ? VOXEL_PALETTE.grassEdgeLeft : VOXEL_PALETTE.grassEdgeRight
    const teeth = [0.28, 0.38, 0.22, 0.34]
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols
      const u1 = (c + 1) / cols
      const drop = teeth[(c + gx + gy) % teeth.length]
      const p0 = bilerp(tl, tr, br, bl, u0, 0)
      const p1 = bilerp(tl, tr, br, bl, u1, 0)
      const p2 = bilerp(tl, tr, br, bl, u1, drop)
      const p3 = bilerp(tl, tr, br, bl, u0, drop)
      fillPoly(ctx, [p0, p1, p2, p3], lipColor)
    }
  }
}

function drawGrassTuft(ctx, cx, cy, halfW, halfH) {
  const px = Math.max(2, Math.round(halfW * 0.11))
  const baseY = Math.round(cy + halfH * 0.1)
  const blades = [
    [-3, 4, VOXEL_PALETTE.tuftDark],
    [-2, 6, VOXEL_PALETTE.tuftMid],
    [-1, 3, VOXEL_PALETTE.tuftLight],
    [0, 7, VOXEL_PALETTE.tuftMid],
    [1, 5, VOXEL_PALETTE.tuftLight],
    [2, 4, VOXEL_PALETTE.tuftDark],
  ]

  for (const [col, hCells, color] of blades) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(cx + col * px), baseY - hCells * px, px, hCells * px)
  }
}

function toMonochromeSprite(img) {
  const c = document.createElement('canvas')
  c.width = img.naturalWidth || img.width
  c.height = img.naturalHeight || img.height
  const cctx = c.getContext('2d')
  cctx.drawImage(img, 0, 0)

  const imgData = cctx.getImageData(0, 0, c.width, c.height)
  const d = imgData.data

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a === 0) continue

    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    // Trim bright anti-aliased cutout halos along translucent sprite boundaries
    if (a < 150 && lum > 205) {
      d[i + 3] = Math.round(a * 0.25)
    }

    // Gentle contrast curve keeps bright hair/wool distinct against #e6e6e6 sky
    const t = lum / 255
    const contrasted = Math.round(clamp(t < 0.5 ? 2 * t * t * 1.1 : (1 - 2 * (1 - t) * (1 - t)) * 0.92, 0, 1) * 255)
    d[i] = contrasted
    d[i + 1] = contrasted
    d[i + 2] = contrasted
  }

  cctx.putImageData(imgData, 0, 0)
  return c
}

function fillPoly(ctx, pts, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1])
  }
  ctx.closePath()
  ctx.fill()
}

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function bilerp(tl, tr, br, bl, u, v) {
  const topX = tl[0] + (tr[0] - tl[0]) * u
  const topY = tl[1] + (tr[1] - tl[1]) * u
  const botX = bl[0] + (br[0] - bl[0]) * u
  const botY = bl[1] + (br[1] - bl[1]) * u
  return [topX + (botX - topX) * v, topY + (botY - topY) * v]
}

function cellHash(a, b, c) {
  return (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0) % 16
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}
