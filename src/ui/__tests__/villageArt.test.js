// 눈 내리는 한옥 마을 배경 그림(villageArt.js) 자동 검사
import { test, expect } from 'vitest'
import { villagePixels, VILLAGE_W, VILLAGE_H, snowflakes } from '../villageArt.js'

// (x, y) 칸을 덮는 네모들의 이름
const at = (pixels, x, y) => pixels.filter((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h).map((p) => p.c)

test('그림은 320 × 180칸이고, 빈 칸 없이 모두 칠해져 있다', () => {
  expect([VILLAGE_W, VILLAGE_H]).toEqual([320, 180])
  const pixels = villagePixels()
  for (const [x, y] of [[0, 0], [319, 0], [0, 179], [319, 179], [160, 90]]) {
    expect(at(pixels, x, y).length).toBe(1)
  }
})

test('위쪽은 밤하늘, 아래쪽은 눈 덮인 땅이다', () => {
  const pixels = villagePixels()
  expect(at(pixels, 5, 2)[0]).toMatch(/^v-sky/)
  expect(at(pixels, 5, 178)[0]).toMatch(/^v-snow/)
})

test('한옥: 기와지붕과 불 켜진 창문이 있고, 지붕 위에 눈이 쌓여 있다', () => {
  const names = new Set(villagePixels().map((p) => p.c))
  for (const name of ['v-roof', 'v-window', 'v-wall', 'v-roof-snow']) expect(names.has(name)).toBe(true)
})

test('그림은 늘 똑같이 만들어진다 (새로 그려도 바뀌지 않는다)', () => {
  expect(JSON.stringify(villagePixels())).toBe(JSON.stringify(villagePixels()))
})

test('내리는 눈송이는 정한 개수만큼, 화면 안 여러 곳에서 서로 다른 속도로 내린다', () => {
  const flakes = snowflakes(50)
  expect(flakes.length).toBe(50)
  for (const f of flakes) {
    expect(f.left).toBeGreaterThanOrEqual(0)
    expect(f.left).toBeLessThan(100)
  }
  expect(new Set(flakes.map((f) => f.duration.toFixed(1))).size).toBeGreaterThan(10)
})

test('그림에 쓰인 색 이름은 모두 실제 색이 정해져 있다', async () => {
  const { VILLAGE_COLORS } = await import('../villageArt.js')
  for (const p of villagePixels()) expect(VILLAGE_COLORS[p.c]).toMatch(/^#[0-9a-f]{6}$/)
})
