// 입체 윷가락 픽셀 그림(stickSprite.js) 자동 검사
import { test, expect } from 'vitest'
import { stickPixels } from '../stickSprite.js'

const marks = (sprite) => sprite.pixels.filter((p) => p.c === 'px-mark').length
const backdo = (sprite) => sprite.pixels.filter((p) => p.c === 'px-backdo').length

test('배가 정면이면 가로 10칸 × 세로 40칸이고, ✕ 무늬는 보이지 않는다', () => {
  const s = stickPixels(0, 0)
  expect(s.w).toBe(10)
  expect(s.h).toBe(40)
  expect(marks(s)).toBe(0)
})

test('등이 정면이면 가로 10칸이고, ✕ 무늬 세 개가 보인다', () => {
  const s = stickPixels(Math.PI, 0)
  expect(s.w).toBe(10)
  expect(marks(s)).toBeGreaterThanOrEqual(30)
})

test('옆으로 섰을 때(90도)도 두께가 남아 사라지지 않는다', () => {
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const s = stickPixels(a, 0)
    expect(s.w).toBeGreaterThanOrEqual(4)
    expect(s.w).toBeLessThanOrEqual(7)
  }
})

test('반쯤 구르면 배와 둥근 등이 나란히 보인다 (나무 색 두 가지가 함께 보인다)', () => {
  const s = stickPixels(Math.PI * 0.35, 0)
  const colors = new Set(s.pixels.map((p) => p.c))
  expect([...colors].some((c) => c.startsWith('px-flat'))).toBe(true)
  expect([...colors].some((c) => c.startsWith('px-round'))).toBe(true)
})

test('재주넘기로 세워지면 길이가 짧아지고 끝의 단면이 보인다', () => {
  const s = stickPixels(0, Math.PI * 0.45)
  expect(s.h).toBeLessThan(20)
  expect(s.pixels.some((p) => p.c === 'px-cap')).toBe(true)
})

test('빽도 가락은 배가 보일 때만 빨간 표시가 보인다', () => {
  expect(backdo(stickPixels(0, 0, { marked: true }))).toBeGreaterThan(0)
  expect(backdo(stickPixels(Math.PI, 0, { marked: true }))).toBe(0)
  expect(backdo(stickPixels(0, 0, { marked: false }))).toBe(0)
})
