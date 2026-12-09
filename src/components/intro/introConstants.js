export const FACE_MAP = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

export const GLYPHS = {
  D: [
    '11111110',
    '11111111',
    '11000011',
    '11000011',
    '11000011',
    '11000011',
    '11000011',
    '11111111',
    '11111110',
  ],
  H: [
    '11000011',
    '11000011',
    '11000011',
    '11111111',
    '11111111',
    '11000011',
    '11000011',
    '11000011',
    '11000011',
  ],
  A: [
    '01111110',
    '11111111',
    '11000011',
    '11000011',
    '11111111',
    '11111111',
    '11000011',
    '11000011',
    '11000011',
  ],
  A_CREEPER: [
    '01111110',
    '11111111',
    '10011001',
    '10011001',
    '11100111',
    '11000011',
    '11000011',
    '11011011',
    '11000011',
  ],
  R: [
    '11111110',
    '11111111',
    '11000011',
    '11000011',
    '11111110',
    '11111100',
    '11001110',
    '11000111',
    '11000011',
  ],
  S: [
    '01111111',
    '11111111',
    '11000000',
    '11111110',
    '01111111',
    '00000011',
    '00000011',
    '11111111',
    '11111110',
  ],
  N: [
    '11000011',
    '11100011',
    '11110011',
    '11110011',
    '11011011',
    '11001111',
    '11001111',
    '11000111',
    '11000011',
  ],
}

export const LOGO_SEQ = ['D', 'H', 'A_CREEPER', 'R', 'S', 'H', 'A', 'N']
export const GLYPH_W = 8
export const GLYPH_H = 9
export const KERNING = 1
export const LOGO_COLS = LOGO_SEQ.length * GLYPH_W + (LOGO_SEQ.length - 1) * KERNING
export const LOGO_ROWS = GLYPH_H

export const CREEPER_BODY = '#d9d9d9'
export const CREEPER_CUTOUT = '#000000'
export const CREEPER_TOP_BEVEL = '#6e6e6e'
export const CREEPER_BOT_BEVEL = '#ffffff'

export const SMOKE_FRAMES = [
  { sizeMul: 2, color: '#e6e6e6', notched: false },
  { sizeMul: 3, color: '#bdbdbd', notched: false },
  { sizeMul: 4, color: '#949494', notched: false },
  { sizeMul: 4, color: '#6e6e6e', notched: true },
  { sizeMul: 2, color: '#4a4a4a', notched: false },
  { sizeMul: 1, color: '#2e2e2e', notched: false },
]

export const DUST_COLORS = ['#b5b5b5', '#787878', '#424242']
export const DEPTH_COLORS = ['#1f1f1f', '#383838', '#595959']

export const SUBDIV = 4
export const GRID = 10 * SUBDIV
export const FUSE_DURATION = 1500
export const FUSE_NORM = 1400
export const STRETCH_STAGGER = 105
export const STRETCH_DUR = 290
export const RIFT_GROW_MS = 720
export const RIFT_OPEN_MS = 840

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))

export function hashCell(i, c, r) {
  return (((i * 83492791) ^ (c * 73856093) ^ (r * 19349663)) >>> 0) % 16
}

export function getPreloaderLogoMetrics(cssW, cssH, dpr = 1) {
  const bufW = Math.round(cssW * dpr)
  const bufH = Math.round(cssH * dpr)
  const maxW = bufW * 0.86
  const maxH = bufH * 0.28
  const logoP = Math.max(
    3,
    Math.min(
      Math.floor(maxW / (LOGO_COLS + 2)),
      Math.floor(maxH / (LOGO_ROWS + 5)),
      Math.round(10 * dpr)
    )
  )

  const totalW = LOGO_COLS * logoP
  const totalH = (LOGO_ROWS + 3) * logoP
  const logoStartX = Math.round((bufW - totalW) / 2)
  const logoStartY = Math.round((bufH - totalH) / 2)

  return {
    bufW,
    bufH,
    logoP,
    logoStartX,
    logoStartY,
    inkWidthCss: (LOGO_COLS * logoP) / dpr,
    inkHeightCss: (GLYPH_H * logoP) / dpr,
    inkTopCss: logoStartY / dpr,
    inkBottomCss: (logoStartY + GLYPH_H * logoP) / dpr,
    inkCenterYCss: (logoStartY + (GLYPH_H * logoP) / 2) / dpr,
  }
}

export function getLogoDitherColor(idx, c, r) {
  const h = hashCell(idx, c, r)
  if (h <= 1) return '#ededed'
  if (h <= 4) return '#c2c2c2'
  if (h === 5) return '#9e9e9e'
  return '#dcdcdc'
}
