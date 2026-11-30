// 둥근 나무판 픽셀 그림(matPixels.js) 자동 검사
import { test, expect } from 'vitest'
import { woodPlatePixels } from '../matPixels.js'

const at = (pixels, x, y) => pixels.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)

test('나무판은 동그랗다: 모서리는 비고 가운데는 차 있다', () => {
  const n = 66
  const pixels = woodPlatePixels(n)
  for (const [x, y] of [[0, 0], [n - 1, 0], [0, n - 1], [n - 1, n - 1]]) expect(at(pixels, x, y)).toBe(false)
  expect(at(pixels, 33, 33)).toBe(true)
})

test('모든 픽셀이 그림 칸 안에 있다', () => {
  for (const p of woodPlatePixels(66)) {
    expect(Math.min(p.x, p.y)).toBeGreaterThanOrEqual(0)
    expect(Math.max(p.x + p.w, p.y + p.h)).toBeLessThanOrEqual(66)
  }
})
