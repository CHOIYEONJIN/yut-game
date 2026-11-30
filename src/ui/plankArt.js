// 로비와 대기실의 픽셀 그림: 눈 쌓인 나무 팻말, 작은 그림(아이콘)
import { makeCanvas, seeded } from './pixelArt.js'

const UNIT = 3 // 픽셀 한 칸 = 3px
const SNOW = '#eef4ff'

// 재질별 색: 테두리, 바탕, 빛, 그늘, 결
const TONES = {
  wood: ['#2b1a0e', '#7a4f2a', '#966438', '#593618', '#6d4524'],
  red: ['#2a0f0c', '#a2382f', '#c65346', '#742019', '#8f2f27'],
  hanji: ['#4e2f17', '#efe3c8', '#fbf4e2', '#d8c39b', '#e4d4b2'],
  night: ['#0e1530', '#1f2d52', '#2a3a63', '#16213f', '#1a2647'],
}

// 나무판 그림: 테두리 → 결 → 못 → 위에 쌓인 눈. width, height는 px
export function plankPixels(width, height, { tone = 'wood', snow = true, seed = 1 } = {}) {
  const w = Math.max(8, Math.round(width / UNIT))
  const h = Math.max(8, Math.round(height / UNIT))
  const top = snow ? 2 : 0
  const [outline, base, light, dark, grain] = TONES[tone]
  const c = makeCanvas(w, h)
  const rand = seeded(seed * 97 + w)

  c.rect(1, top, w - 2, h - top, outline)
  c.rect(0, top + 1, w, h - top - 2, outline)
  c.rect(1, top + 1, w - 2, h - top - 2, base)
  c.rect(1, top + 1, w - 2, 1, light)
  c.rect(1, top + 1, 1, h - top - 3, light)
  c.rect(1, h - 3, w - 2, 2, dark)
  // 나뭇결 (한지는 섬유 무늬)
  for (let n = 0; n < (w * h) / 60; n++) {
    const len = 3 + Math.floor(rand() * 7)
    const x = 2 + Math.floor(rand() * Math.max(1, w - len - 4))
    const y = top + 3 + Math.floor(rand() * Math.max(1, h - top - 7))
    c.rect(x, y, Math.max(0, Math.min(len, w - x - 2)), 1, grain)
  }
  // 네 귀퉁이의 못
  if (tone !== 'hanji') {
    for (const x of [3, w - 4]) {
      for (const y of [top + 3, h - 5]) {
        c.set(x, y, '#e2b24a')
        c.set(x, y + 1, outline)
      }
    }
  }
  // 위에 쌓인 눈: 두께가 들쭉날쭉하다
  if (snow) {
    let d = 1
    for (let x = 1; x < w - 1; x++) {
      if (rand() < 0.22) d = Math.max(0, Math.min(3, d + (rand() < 0.5 ? -1 : 1)))
      c.rect(x, d ? 0 : 1, 1, 2 + d, SNOW)
      c.set(x, 2 + d, '#c3cfe2')
    }
  }
  return { w, h, pixels: c.toPixels() }
}

const cache = new Map()

// 나무판 그림을 배경으로 쓸 이미지 주소로 만든다 (한 번 만든 것은 다시 쓴다). 그릴 수 없는 환경이면 undefined
export function plankImage(width, height, options = {}) {
  if (typeof document === 'undefined') return undefined
  const key = `${Math.round(width)}x${Math.round(height)}-${options.tone}-${options.snow}-${options.seed}`
  if (!cache.has(key)) {
    const { w, h, pixels } = plankPixels(width, height, options)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    for (const p of pixels) {
      ctx.fillStyle = p.fill
      ctx.fillRect(p.x, p.y, p.w, p.h)
    }
    cache.set(key, `url(${canvas.toDataURL()})`)
  }
  return cache.get(key)
}

// 팻말에 넣는 작은 그림 (9 × 9칸)
export const ICONS = {
  bolt: ['....###..', '...###...', '..###....', '.######..', '...###...', '..###....', '.##......', '.#.......', '.........'],
  home: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#.....#.', '.#.##..#.', '.#.##..#.', '.######..'],
  key: ['.........', '.###.....', '#...#....', '#...#####', '#...#.#.#', '.###..#..', '.........', '.........', '.........'],
  sun: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
  lock: ['..###....', '.#...#...', '.#...#...', '#######..', '#######..', '###.###..', '###.###..', '#######..', '.........'],
}
