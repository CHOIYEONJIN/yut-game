// 앱 아이콘 만들기 (카카오 비즈 앱 등에 쓰는 정사각형 PNG)
// 32 × 32칸 픽셀 그림을 한 칸 16px로 키워 512 × 512 PNG로 저장한다.
// 그림: 쪽빛 바탕에 둥근 모서리 멍석, 그 위에 윷가락 4개 (배 2개, ✕ 무늬 등 2개)
// 실행: node scripts/make-icon.mjs  →  docs/app-icon.png
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const N = 32 // 칸 수
const SCALE = 16 // 한 칸 = 16px
const COLORS = {
  bg: '#1f2b47',
  matOutline: '#3d2414',
  matEdge: '#8a6530',
  mat: '#cfa964',
  matLine: '#b8904f',
  outline: '#3d2414',
  cap: '#e8c48e',
  flat: '#d9a467',
  flatLight: '#ebc08a',
  round: '#9a6233',
  roundLight: '#b0733e',
  roundDark: '#66391a',
  mark: '#24130a',
}

const grid = Array.from({ length: N }, () => new Array(N).fill('bg'))
const rect = (x, y, w, h, c) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) grid[j][i] = c
}

// 멍석: 모서리를 한 칸 깎은 사각형, 가장자리 띠, 짚 줄
rect(2, 3, 28, 26, 'matOutline')
rect(3, 2, 26, 28, 'matOutline')
rect(3, 3, 26, 26, 'matEdge')
rect(4, 4, 24, 24, 'mat')
for (let y = 6; y < 28; y += 3) rect(4, y, 24, 1, 'matLine')

// 윷가락 하나: 폭 5칸, 길이 22칸. flat이면 배(밝은 나무), 아니면 등(짙은 나무 + ✕ 무늬)
function stick(x, flat) {
  const y = 5
  const w = 5
  const h = 22
  rect(x + 1, y, w - 2, 1, 'outline')
  rect(x, y + 1, w, h - 2, 'outline')
  rect(x + 1, y + h - 1, w - 2, 1, 'outline')
  rect(x + 1, y + 1, w - 2, 2, 'cap') // 잘린 나무 단면
  if (flat) {
    rect(x + 1, y + 3, w - 2, h - 4, 'flat')
    rect(x + 1, y + 3, 1, h - 4, 'flatLight')
  } else {
    rect(x + 1, y + 3, w - 2, h - 4, 'round')
    rect(x + 1, y + 3, 1, h - 4, 'roundLight')
    rect(x + w - 2, y + 3, 1, h - 4, 'roundDark')
    // ✕ 무늬 세 개 (3 × 3칸)
    for (const top of [y + 5, y + 10, y + 15]) {
      rect(x + 1, top, 1, 1, 'mark')
      rect(x + 3, top, 1, 1, 'mark')
      rect(x + 2, top + 1, 1, 1, 'mark')
      rect(x + 1, top + 2, 1, 1, 'mark')
      rect(x + 3, top + 2, 1, 1, 'mark')
    }
  }
}
stick(5, true)
stick(11, false)
stick(17, true)
stick(23, false)

// ---------- PNG 저장 (외부 라이브러리 없이) ----------
const size = N * SCALE
const raw = Buffer.alloc((size * 3 + 1) * size)
const hex = (c) => [1, 3, 5].map((i) => parseInt(COLORS[c].slice(i, i + 2), 16))
for (let y = 0; y < size; y++) {
  raw[y * (size * 3 + 1)] = 0 // 줄마다 필터 없음
  for (let x = 0; x < size; x++) {
    const [r, g, b] = hex(grid[Math.floor(y / SCALE)][Math.floor(x / SCALE)])
    const o = y * (size * 3 + 1) + 1 + x * 3
    raw[o] = r
    raw[o + 1] = g
    raw[o + 2] = b
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const c = Buffer.alloc(4)
  c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(size, 0)
ihdr.writeUInt32BE(size, 4)
ihdr[8] = 8 // 색 깊이
ihdr[9] = 2 // RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync('docs/app-icon.png', png)
console.log(`docs/app-icon.png (${size} × ${size}, ${png.length} bytes)`)
