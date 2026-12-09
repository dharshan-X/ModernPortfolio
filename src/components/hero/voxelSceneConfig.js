export const VOXEL_PALETTE = {
  grassTopBase: '#d6d6d6',
  grassTopLight: '#e4e4e4',
  grassTopDark: '#c0c0c0',
  grassRidge: '#f5f5f5',

  dirtLeftBase: '#7a7a7a',
  dirtLeftLight: '#8a8a8a',
  dirtLeftDark: '#686868',
  grassEdgeLeft: '#b8b8b8',

  dirtRightBase: '#363636',
  dirtRightLight: '#444444',
  dirtRightDark: '#292929',
  grassEdgeRight: '#696969',

  stoneTop: '#9c9c9c',
  stoneLeft: '#575757',
  stoneRight: '#242424',

  caveTop: '#454545',
  caveLeft: '#1b1b1b',
  caveRight: '#0b0b0b',

  tuftLight: '#949494',
  tuftMid: '#636363',
  tuftDark: '#363636',

  ambientOcclusion: 'rgba(0, 0, 0, 0.22)',
  spriteShadow: 'rgba(0, 0, 0, 0.28)',
}

// Helper builds a solid column from gz=-2 up to topGz so terrain extends flush into 60dvh and screen edges
function buildColumn(gx, gy, topGz, topMat = 'grass', underMat = 'dirt') {
  const cols = []
  for (let gz = -2; gz < topGz; gz++) {
    cols.push([gx, gy, gz, underMat])
  }
  cols.push([gx, gy, topGz, topMat])
  return cols
}

// Left hillside emerging out of the left viewport edge (gx - gy <= 0 sits on/beyond x = 0)
export const LEFT_HILL_BLOCKS = [
  // Deep off-screen & edge cliff wall (k = gx - gy in -3..0)
  ...buildColumn(0, 3, 3),
  ...buildColumn(0, 2, 4),
  ...buildColumn(0, 1, 4),
  ...buildColumn(0, 0, 4),
  ...buildColumn(1, 4, 2),
  ...buildColumn(1, 3, 3),
  ...buildColumn(1, 2, 3),
  ...buildColumn(1, 1, 3),
  ...buildColumn(2, 4, 2),
  ...buildColumn(2, 3, 2),
  ...buildColumn(2, 2, 3),

  // Upper & mid terraces stepping rightward into the screen (k = 1..3)
  ...buildColumn(1, 0, 3),
  ...buildColumn(2, 1, 3),
  ...buildColumn(2, 0, 2),
  ...buildColumn(3, 3, 1),
  ...buildColumn(3, 2, 2),
  ...buildColumn(3, 1, 2),
  ...buildColumn(3, 0, 2),

  // Lower inner ledges stepping down toward DHARSHAN (k = 4..6)
  ...buildColumn(4, 2, 1),
  ...buildColumn(4, 1, 1),
  ...buildColumn(4, 0, 1),
  ...buildColumn(5, 1, 0),
  ...buildColumn(5, 0, 1),
  ...buildColumn(6, 0, 0),
]

export const LEFT_HILL_TUFTS = [
  [0, 0, 4],
  [1, 0, 3],
  [3, 0, 2],
  [3, 3, 1],
  [4, 2, 1],
  [6, 0, 0],
]

export const LEFT_HILL_MOBS = [
  { key: 'alex', gx: 2, gy: 1, gz: 3, heightMul: 2.3, offsetX: -0.05, offsetY: 0.08 },
  { key: 'wolf', gx: 2, gy: 0, gz: 2, heightMul: 1.45, offsetX: 0.02, offsetY: 0.08 },
  { key: 'steve', gx: 3, gy: 2, gz: 2, heightMul: 2.3, offsetX: 0.04, offsetY: 0.12 },
  { key: 'pig', gx: 4, gy: 1, gz: 1, heightMul: 1.35, offsetX: 0.02, offsetY: 0.1 },
  { key: 'sheep', gx: 5, gy: 0, gz: 1, heightMul: 1.75, offsetX: -0.02, offsetY: 0.06 },
]

// Right hillside emerging out of the right viewport edge (gy - gx <= 0 sits on/beyond x = width)
export const RIGHT_HILL_BLOCKS = [
  // Deep off-screen & edge cliff wall (k = gy - gx in -3..0)
  ...buildColumn(3, 0, 3),
  ...buildColumn(2, 0, 4),
  ...buildColumn(1, 0, 4),
  ...buildColumn(0, 0, 4),
  ...buildColumn(4, 1, 2),
  ...buildColumn(3, 1, 3),
  ...buildColumn(2, 1, 3),
  ...buildColumn(1, 1, 3),
  ...buildColumn(4, 2, 2),
  ...buildColumn(3, 2, 2),
  ...buildColumn(2, 2, 3),

  // Upper ridge & shadowed cave alcove (cave floor at (1, 3, 1) with lower step (2, 4, 0) in front)
  ...buildColumn(0, 1, 3),
  ...buildColumn(1, 2, 2, 'cave', 'dirt'),
  [1, 2, 4, 'grass'], // high cave roof
  [0, 2, -2, 'dirt'], [0, 2, -1, 'dirt'], [0, 2, 0, 'dirt'], [0, 2, 1, 'stone'],
  [0, 2, 2, 'cave'], [0, 2, 3, 'stone'], [0, 2, 4, 'grass'],
  ...buildColumn(3, 3, 1),
  ...buildColumn(2, 3, 0, 'stone', 'dirt'),
  ...buildColumn(1, 3, 1, 'stone', 'dirt'),
  ...buildColumn(0, 3, 2),

  // Lower inner ledges stepping down toward DHARSHAN (k = 4..6)
  ...buildColumn(2, 4, 0),
  ...buildColumn(1, 4, 1),
  ...buildColumn(0, 4, 1),
  ...buildColumn(1, 5, 0),
  ...buildColumn(0, 5, 1),
  ...buildColumn(0, 6, 0),
]

export const RIGHT_HILL_TUFTS = [
  [0, 0, 4],
  [1, 1, 3],
  [0, 3, 2],
  [3, 3, 1],
  [2, 4, 0],
  [0, 6, 0],
]

export const RIGHT_HILL_MOBS = [
  { key: 'creeper', gx: 0, gy: 1, gz: 3, heightMul: 2.3, offsetX: 0.0, offsetY: 0.08 },
  { key: 'skeleton', gx: 1, gy: 3, gz: 1, heightMul: 1.85, offsetX: 0.05, offsetY: 0.08 },
  { key: 'zombie', gx: 1, gy: 4, gz: 1, heightMul: 2.15, offsetX: -0.02, offsetY: 0.12 },
  { key: 'spider', gx: 0, gy: 5, gz: 1, heightMul: 1.65, offsetX: 0.0, offsetY: 0.1 },
]

export const MOB_FILES = {
  alex: '/assets/minecraft/alex.png',
  wolf: '/assets/minecraft/wolf.png',
  steve: '/assets/minecraft/steve.png',
  pig: '/assets/minecraft/pig.png',
  sheep: '/assets/minecraft/sheep.png',
  creeper: '/assets/minecraft/creeper.png',
  skeleton: '/assets/minecraft/skeleton.png',
  zombie: '/assets/minecraft/zombie.png',
  spider: '/assets/minecraft/spider.png',
}
