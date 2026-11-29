// 배경: 눈 내리는 밤의 한옥 마을 (2D 픽셀 그림)
// 320 × 180칸의 작은 그림을 만들고, 화면에서는 크게 늘려서 또렷한 픽셀로 보여 준다.
// 뒤에서부터 앞으로 겹쳐 칠한다: 밤하늘 → 별, 달 → 먼 산 → 가까운 산 → 소나무 → 한옥 → 돌담 → 눈 덮인 땅
// 돌려주는 값: [{ x, y, w, h, c(색 이름) }]. 실제 색은 아래 VILLAGE_COLORS에 있다.
// (화면에서는 한 번만 그림 한 장으로 만들어 배경으로 쓴다: VillageBackdrop.jsx)
import { makeCanvas, seeded, inCircle } from './pixelArt.js'

export const VILLAGE_W = 320
export const VILLAGE_H = 180
const GROUND = 152 // 땅이 시작하는 줄

// 색 이름 → 실제 색
export const VILLAGE_COLORS = {
  'v-sky-0': '#0e1530',
  'v-sky-1': '#16213f',
  'v-sky-2': '#1f2d52',
  'v-sky-3': '#2a3a63',
  'v-star': '#7f8db3',
  'v-star-bright': '#dfe6f7',
  'v-moon': '#f3edd2',
  'v-moon-shade': '#d9d0ad',
  'v-moon-glow': '#3a4a78',
  'v-mountain-far': '#2c3a63',
  'v-mountain-far-snow': '#7d8db5',
  'v-mountain': '#1c2747',
  'v-mountain-snow': '#a7b6d6',
  'v-trunk': '#3b2817',
  'v-pine': '#1f3b33',
  'v-pine-snow': '#dfe8f5',
  'v-stone': '#6f7381',
  'v-wall': '#d8ccb0',
  'v-timber': '#4a2f1b',
  'v-window': '#f2c86b', // 불 켜진 창호지
  'v-window-grid': '#b8823a',
  'v-roof': '#2d313d',
  'v-roof-line': '#22252f',
  'v-roof-dark': '#191b22',
  'v-roof-snow': '#e9eff8',
  'v-wallstone': '#5d6170',
  'v-wallstone-dark': '#4a4d5a',
  'v-snow': '#e4ebf6',
  'v-snow-shade': '#c3cfe2',
}

let cache = null

export function villagePixels() {
  if (cache) return cache
  const c = makeCanvas(VILLAGE_W, VILLAGE_H)
  const rand = seeded(11)

  // 1) 밤하늘: 위는 짙고 아래로 갈수록 옅은 쪽빛. 띠 사이는 체크무늬로 섞어 부드럽게 넘어간다
  const SKY = ['v-sky-0', 'v-sky-1', 'v-sky-2', 'v-sky-3']
  const BAND = 30
  for (let y = 0; y < GROUND; y++) {
    const band = Math.min(SKY.length - 1, Math.floor(y / BAND))
    const next = Math.min(SKY.length - 1, band + 1)
    const edge = y % BAND >= BAND - 4 // 띠의 마지막 몇 줄은 다음 색과 섞는다
    for (let x = 0; x < VILLAGE_W; x++) c.set(x, y, edge && (x + y) % 2 === 0 ? SKY[next] : SKY[band])
  }

  // 2) 별과 달
  for (let n = 0; n < 45; n++) c.set(Math.floor(rand() * VILLAGE_W), Math.floor(rand() * 70), rand() < 0.3 ? 'v-star-bright' : 'v-star')
  const moon = { x: 262, y: 30 }
  for (let dy = -12; dy <= 12; dy++) {
    for (let dx = -12; dx <= 12; dx++) {
      if (inCircle(dx, dy, 8)) c.set(moon.x + dx, moon.y + dy, dx + dy > 6 ? 'v-moon-shade' : 'v-moon')
      else if (inCircle(dx, dy, 11) && (dx + dy) % 2 === 0) c.set(moon.x + dx, moon.y + dy, 'v-moon-glow')
    }
  }

  // 3) 산: 먼 산(옅게)과 가까운 산(짙게). 꼭대기 몇 줄은 눈이 덮여 밝다
  const ridge = (top, cls, snowCls, f) => {
    for (let x = 0; x < VILLAGE_W; x++) {
      const h = Math.round(f(x))
      for (let y = h; y < GROUND; y++) c.set(x, y, y < h + 2 || (y < h + 4 && (x + y) % 3 === 0) ? snowCls : cls)
    }
  }
  ridge(0, 'v-mountain-far', 'v-mountain-far-snow', (x) => 92 + 12 * Math.sin(x / 37) + 6 * Math.sin(x / 13 + 1))
  ridge(0, 'v-mountain', 'v-mountain-snow', (x) => 116 + 9 * Math.sin(x / 29 + 2) + 4 * Math.sin(x / 9))

  // 4) 소나무: 층층이 쌓인 짙은 초록 세모, 층마다 위에 눈
  const pine = (cx, baseY, layers) => {
    c.rect(cx - 1, baseY - 4, 2, 4, 'v-trunk')
    for (let l = 0; l < layers; l++) {
      const top = baseY - 4 - (l + 1) * 6
      for (let r = 0; r < 8; r++) {
        const half = Math.floor(r * 0.9) + 1
        c.rect(cx - half, top + r, half * 2, 1, r < 2 ? 'v-pine-snow' : 'v-pine')
      }
    }
  }
  pine(88, GROUND, 4)
  pine(160, GROUND - 2, 3)
  pine(305, GROUND, 5)

  // 5) 한옥: 기단(돌) 위에 나무 기둥과 흰 벽, 불 켜진 창호지 창문, 처마 끝이 살짝 들린 기와지붕과 그 위의 눈
  const house = (x0, w, baseY, wallH, roofH) => {
    const wallTop = baseY - wallH
    c.rect(x0, baseY, w, 2, 'v-stone') // 기단
    c.rect(x0 + 3, wallTop, w - 6, wallH, 'v-wall')
    // 기둥 사이마다 창문 (창살 무늬)
    const bays = Math.max(2, Math.round((w - 6) / 10))
    const bayW = (w - 6) / bays
    for (let b = 0; b <= bays; b++) c.rect(Math.round(x0 + 3 + b * bayW), wallTop, 1, wallH, 'v-timber')
    c.rect(x0 + 3, wallTop, w - 6, 1, 'v-timber')
    for (let b = 0; b < bays; b++) {
      const wx = Math.round(x0 + 3 + b * bayW) + 2
      const ww = Math.round(bayW) - 3
      const wy = wallTop + 3
      const wh = wallH - 5
      c.rect(wx, wy, ww, wh, 'v-window')
      for (let i = wx + 2; i < wx + ww; i += 3) c.rect(i, wy, 1, wh, 'v-window-grid')
      for (let j = wy + 2; j < wy + wh; j += 3) c.rect(wx, j, ww, 1, 'v-window-grid')
    }
    // 지붕: 기와. 아래로 갈수록 점점 더 크게 벌어져서(오목한 곡선) 처마가 밖으로 휘어 나가고,
    // 처마 양끝은 위로 들려 올라간다 (한옥 지붕의 모양)
    const cx = x0 + w / 2
    const roofTop = wallTop - roofH
    const roofHalf = (r) => Math.round(w / 2 - 9 + ((r + 1) / roofH) ** 2 * 17)
    for (let r = 0; r < roofH; r++) {
      const half = roofHalf(r)
      c.rect(Math.round(cx - half), roofTop + r, half * 2, 1, r % 2 === 0 ? 'v-roof' : 'v-roof-line')
    }
    // 처마 끝이 들린 부분: 맨 아래 줄 양끝에서 바깥 위로 두 칸 올라간다
    const eave = roofHalf(roofH - 1)
    for (const side of [-1, 1]) {
      const ex = Math.round(cx + side * eave)
      c.rect(side < 0 ? ex - 2 : ex, wallTop - 2, 2, 1, 'v-roof')
      c.rect(side < 0 ? ex - 3 : ex + 1, wallTop - 3, 2, 1, 'v-roof')
      c.rect(side < 0 ? ex - 3 : ex + 1, wallTop - 4, 2, 1, 'v-roof-snow')
    }
    // 용마루(지붕 꼭대기)와 그 위의 눈. 양끝이 살짝 솟는다
    const ridgeHalf = roofHalf(0) + 1
    c.rect(Math.round(cx - ridgeHalf), roofTop - 1, ridgeHalf * 2, 1, 'v-roof-dark')
    c.rect(Math.round(cx - ridgeHalf) - 1, roofTop - 2, 2, 1, 'v-roof-dark')
    c.rect(Math.round(cx + ridgeHalf) - 1, roofTop - 2, 2, 1, 'v-roof-dark')
    c.rect(Math.round(cx - ridgeHalf) + 1, roofTop - 2, ridgeHalf * 2 - 2, 1, 'v-roof-snow')
    // 지붕 위 눈: 위쪽 두 줄은 덮이고, 그 아래는 군데군데
    for (let r = 0; r < roofH - 1; r++) {
      const half = roofHalf(r)
      for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) {
        if (r < 2 || rand() < 0.35 - r * 0.05) c.set(x, roofTop + r, 'v-roof-snow')
      }
    }
  }
  house(14, 64, GROUND - 2, 16, 9)
  house(102, 48, GROUND - 6, 13, 8)
  house(176, 78, GROUND - 2, 18, 10)
  house(262, 46, GROUND - 4, 13, 8)

  // 6) 돌담: 땅 바로 위에 낮게, 돌마다 색이 조금씩 다르고 위에 눈
  for (let y = GROUND - 1; y < GROUND + 6; y += 3) {
    for (let x = (y % 2) * 3; x < VILLAGE_W; x += 6) {
      c.rect(x, y, 5, 2, rand() < 0.5 ? 'v-wallstone' : 'v-wallstone-dark')
    }
  }
  c.rect(0, GROUND - 2, VILLAGE_W, 1, 'v-snow')

  // 7) 눈 덮인 땅: 밝은 눈에 옅은 그늘 무늬
  for (let y = GROUND + 6; y < VILLAGE_H; y++) {
    for (let x = 0; x < VILLAGE_W; x++) {
      const shade = Math.sin(x / 11 + y / 3) > 0.7 && (x + y) % 2 === 0
      c.set(x, y, shade ? 'v-snow-shade' : 'v-snow')
    }
  }

  cache = c.toPixels()
  return cache
}

// 내리는 눈송이 목록: [{ left(화면 가로 %), size(px), duration(초), delay(초), drift(px), opacity }]
export function snowflakes(count, seed = 3) {
  const rand = seeded(seed)
  return Array.from({ length: count }, () => ({
    left: rand() * 100,
    size: 2 + Math.floor(rand() * 3) * 2, // 2, 4, 6px (작을수록 멀리 있는 눈)
    duration: 8 + rand() * 10,
    delay: -rand() * 18, // 처음부터 화면 곳곳에 눈이 있도록 미리 내리고 있던 것처럼 시작
    drift: (rand() - 0.5) * 60,
    opacity: 0.5 + rand() * 0.5,
  }))
}
