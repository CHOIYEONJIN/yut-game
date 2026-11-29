// 윷판과 말 픽셀 그림(pixelArt.js) 자동 검사
import { test, expect } from 'vitest'
import { pieceSprite, boardPixels, BOARD_UNIT, BOARD_ORIGIN, MARKS } from '../pixelArt.js'
import { POINTS } from '../boardLayout.js'
import { PLAYER_COLORS } from '../../rules/game.js'

const markCells = (sprite) =>
  sprite.pixels
    .filter((p) => p.c === 'px-piece-mark')
    .map((p) => `${p.x},${p.y}`)
    .sort()
    .join(' ')

test('말은 13 × 13칸 동그란 모양이고, 가장자리는 진한 테두리다', () => {
  const s = pieceSprite(PLAYER_COLORS[0], 'dot')
  expect(s.size).toBe(13)
  const at = (x, y) => s.pixels.filter((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)
  expect(at(0, 0)).toEqual([]) // 모서리는 비어 있다 (동그라미)
  expect(at(6, 0).some((p) => p.c === 'px-piece-outline')).toBe(true) // 위쪽 가운데는 테두리
})

test('플레이어마다 말 가운데 무늬(점, 세모, 네모, 마름모)가 서로 다르다', () => {
  expect(MARKS).toEqual(['dot', 'triangle', 'square', 'diamond'])
  const shapes = MARKS.map((m) => markCells(pieceSprite(PLAYER_COLORS[0], m)))
  expect(new Set(shapes).size).toBe(4)
  for (const shape of shapes) expect(shape.length).toBeGreaterThan(0)
})

test('말 색은 플레이어 색을 바탕으로 밝은 쪽과 어두운 쪽이 있다', () => {
  const fills = new Set(pieceSprite('#e53935', 'dot').pixels.map((p) => p.fill).filter(Boolean))
  expect(fills.has('#e53935')).toBe(true)
  expect(fills.size).toBeGreaterThanOrEqual(3)
})

test('윷판 그림의 모든 칸 자리에 칸 픽셀이 있다', () => {
  const pixels = boardPixels()
  for (const p of Object.values(POINTS)) {
    const ux = Math.round((p.x - BOARD_ORIGIN) / BOARD_UNIT)
    const uy = Math.round((p.y - BOARD_ORIGIN) / BOARD_UNIT)
    const here = pixels.filter((q) => ux >= q.x && ux < q.x + q.w && uy >= q.y && uy < q.y + q.h)
    expect(here.some((q) => q.c.startsWith('px-cell'))).toBe(true)
  }
})
