// 윷판과 말의 픽셀 그림 만들기 (2D 픽셀 그림체, 눈 내리는 한옥 마을 분위기)
// 그림은 "칸(픽셀)" 단위의 네모 목록으로 만든다: { x, y, w, h, c(CSS 이름) 또는 fill(색) }
// 화면 부품(Board.jsx, PieceIcon.jsx)은 이 목록을 받아 네모를 그리기만 한다.
import { POINTS, BIG_POINTS } from './boardLayout.js'

// ---------- 공통 도우미 ----------

// 칸마다 색을 칠한 뒤, 같은 줄에서 같은 색이 이어지는 칸들을 네모 하나로 합친다 (그릴 네모 수를 줄이기 위해)
export function makeCanvas(w, h) {
  const cells = Array.from({ length: h }, () => new Array(w).fill(null))
  return {
    set(x, y, paint) {
      if (x >= 0 && y >= 0 && x < w && y < h) cells[y][x] = paint
    },
    rect(x, y, rw, rh, paint) {
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) this.set(i, j, paint)
    },
    toPixels() {
      const pixels = []
      cells.forEach((row, y) => {
        let x = 0
        while (x < w) {
          const paint = row[x]
          let end = x + 1
          while (end < w && row[end] === paint) end++
          if (paint) pixels.push({ x, y, w: end - x, h: 1, ...(paint.startsWith('#') ? { fill: paint } : { c: paint }) })
          x = end
        }
      })
      return pixels
    },
  }
}

// 픽셀 동그라미 안쪽인지 (가운데에서 dx, dy만큼 떨어진 칸)
export const inCircle = (dx, dy, r) => dx * dx + dy * dy <= r * r + r * 0.8

// 색을 밝게(amount > 0) 또는 어둡게(amount < 0) 섞는다
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c) => Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount))
  const r = mix((n >> 16) & 255)
  const g = mix((n >> 8) & 255)
  const b = mix(n & 255)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

// ---------- 말 ----------

// 플레이어 번호(0~3)마다 말 가운데에 넣는 무늬. 색이 잘 구분되지 않아도 누구 말인지 알 수 있게 한다.
export const MARKS = ['dot', 'triangle', 'square', 'diamond']
const MARK_SHAPES = {
  dot: ['.###.', '#####', '#####', '#####', '.###.'],
  triangle: ['..#..', '.###.', '.###.', '#####', '#####'],
  square: ['#####', '#####', '#####', '#####', '#####'],
  diamond: ['..#..', '.###.', '#####', '.###.', '..#..'],
}

const PIECE_SIZE = 13 // 말은 13 × 13칸
const spriteCache = new Map()

// 말 픽셀 그림: { size, pixels }
// 진한 테두리 → 플레이어 색 (왼쪽 위는 밝게, 오른쪽 아래는 어둡게) → 가운데 무늬
export function pieceSprite(color, mark) {
  const key = `${color}-${mark}`
  if (spriteCache.has(key)) return spriteCache.get(key)
  const c = makeCanvas(PIECE_SIZE, PIECE_SIZE)
  const mid = (PIECE_SIZE - 1) / 2
  for (let y = 0; y < PIECE_SIZE; y++) {
    for (let x = 0; x < PIECE_SIZE; x++) {
      const dx = x - mid
      const dy = y - mid
      if (!inCircle(dx, dy, mid)) continue
      if (!inCircle(dx, dy, mid - 1)) c.set(x, y, 'px-piece-outline')
      else if (dx + dy <= -6) c.set(x, y, shade(color, 0.45)) // 빛을 받는 곳
      else if (dx + dy <= -3) c.set(x, y, shade(color, 0.2))
      else if (dx + dy >= 5) c.set(x, y, shade(color, -0.3)) // 그늘
      else c.set(x, y, color)
    }
  }
  // 반짝이는 점
  c.set(3, 3, shade(color, 0.7))
  c.set(4, 3, shade(color, 0.7))
  c.set(3, 4, shade(color, 0.7))
  // 가운데 무늬 (5 × 5칸)
  MARK_SHAPES[mark].forEach((row, j) => {
    ;[...row].forEach((ch, i) => {
      if (ch === '#') c.set(4 + i, 4 + j, 'px-piece-mark')
    })
  })
  const sprite = { size: PIECE_SIZE, pixels: c.toPixels() }
  spriteCache.set(key, sprite)
  return sprite
}

// ---------- 윷판 ----------

export const BOARD_UNIT = 5 // 윷판 한 칸 = 5px
export const BOARD_ORIGIN = -50 // 윷판 그림의 왼쪽 위 (윷판 좌표). 칸 좌표 = (좌표 - (-50)) / 5
const BOARD_SIZE = 140 // 140칸 = 700px (-50 ~ 650)
const FRAME = 4 // 나무 테두리 두께 (칸)
const toUnit = (v) => Math.round((v - BOARD_ORIGIN) / BOARD_UNIT)

// 한지 섬유 무늬를 늘 같은 자리에 찍기 위한 정해진 순서의 "무작위" 숫자
export function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

let boardCache = null

// 윷판 픽셀 그림 (나무 테두리, 한지 바탕, 선, 칸). 늘 같으므로 한 번만 만든다
export function boardPixels() {
  if (boardCache) return boardCache
  const N = BOARD_SIZE
  const c = makeCanvas(N, N)

  // 1) 나무 테두리 (모서리는 한 칸 깎음): 진한 테두리 → 나무 → 위/왼쪽은 밝게, 아래/오른쪽은 어둡게
  c.rect(1, 0, N - 2, N, 'px-frame-outline')
  c.rect(0, 1, N, N - 2, 'px-frame-outline')
  c.rect(1, 1, N - 2, N - 2, 'px-frame')
  c.rect(1, 1, N - 2, 1, 'px-frame-light')
  c.rect(1, 1, 1, N - 2, 'px-frame-light')
  c.rect(1, N - 2, N - 2, 1, 'px-frame-dark')
  c.rect(N - 2, 1, 1, N - 2, 'px-frame-dark')
  c.rect(FRAME - 1, FRAME - 1, N - 2 * FRAME + 2, N - 2 * FRAME + 2, 'px-frame-outline')

  // 2) 한지 바탕과 섬유 무늬 (옅은 짧은 줄)
  c.rect(FRAME, FRAME, N - 2 * FRAME, N - 2 * FRAME, 'px-paper')
  const rand = seeded(7)
  for (let n = 0; n < 160; n++) {
    const x = FRAME + 1 + Math.floor(rand() * (N - 2 * FRAME - 4))
    const y = FRAME + 1 + Math.floor(rand() * (N - 2 * FRAME - 2))
    const len = 1 + Math.floor(rand() * 3)
    c.rect(x, y, len, 1, rand() < 0.5 ? 'px-paper-dark' : 'px-paper-light')
  }

  // 3) 선: 네 변은 곧은 띠, 두 대각선은 계단처럼 쌓은 픽셀
  const lo = toUnit(0)
  const hi = toUnit(600)
  c.rect(lo, lo, hi - lo + 1, 1, 'px-board-line')
  c.rect(lo, hi, hi - lo + 1, 1, 'px-board-line')
  c.rect(lo, lo, 1, hi - lo + 1, 'px-board-line')
  c.rect(hi, lo, 1, hi - lo + 1, 'px-board-line')
  for (let k = 0; k <= hi - lo; k++) {
    c.set(lo + k, lo + k, 'px-board-line') // 10번 → 0번
    c.set(lo + k + 1, lo + k, 'px-board-line')
    c.set(hi - k, lo + k, 'px-board-line') // 5번 → 15번
    c.set(hi - k - 1, lo + k, 'px-board-line')
  }

  // 4) 칸: 보통 칸은 작은 동그라미, 큰 칸(모서리, 가운데, 출발점)은 꽃 문양을 넣는다
  const PETALS = [[0, -2], [0, -3], [0, 2], [0, 3], [-2, 0], [-3, 0], [2, 0], [3, 0]]
  const LEAVES = [[-2, -2], [2, -2], [-2, 2], [2, 2]]
  for (const [pos, p] of Object.entries(POINTS)) {
    const cx = toUnit(p.x)
    const cy = toUnit(p.y)
    const big = BIG_POINTS.includes(Number(pos))
    const r = big ? 5 : 3
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (!inCircle(dx, dy, r)) continue
        c.set(cx + dx, cy + dy, inCircle(dx, dy, r - 1) ? 'px-cell-fill' : 'px-cell-ring')
      }
    }
    if (big) {
      for (const [dx, dy] of PETALS) c.set(cx + dx, cy + dy, 'px-cell-petal')
      for (const [dx, dy] of LEAVES) c.set(cx + dx, cy + dy, 'px-cell-leaf')
      c.set(cx, cy, 'px-cell-heart')
    }
  }

  boardCache = c.toPixels()
  return boardCache
}
