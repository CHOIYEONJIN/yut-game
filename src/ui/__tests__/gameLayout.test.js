// 게임 화면 자리 계산(gameLayout.js) 자동 검사
import { test, expect } from 'vitest'
import { gameLayout } from '../gameLayout.js'

const N = { left: 44, right: 44, top: 0, bottom: 0 } // 양쪽 노치
const SIZES = [
  [844, 390, N, 330],
  [844, 340, N, 280],
  [667, 331, undefined, 271],
  [844, 390, { ...N, right: 0 }, 330],
  [844, 390, { ...N, bottom: 21 }, 300],
  [1366, 768, undefined, 600],
  [1920, 1080, undefined, 850],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

test.each(SIZES)('%i×%i: 모두 화면 안, 겹침 없음, 윷판은 네모', (width, height, safe, minBoard) => {
  const g = gameLayout({ width, height, safe })
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  const boxes = [g.bar, g.board, g.finish, g.home, g.leave, g.panel]
  for (const b of boxes) {
    expect(b.left).toBeGreaterThanOrEqual(s.left)
    expect(b.top).toBeGreaterThanOrEqual(s.top)
    expect(b.left + b.width).toBeLessThanOrEqual(width - s.right)
    expect(b.top + b.height).toBeLessThanOrEqual(height - s.bottom)
  }
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  expect(g.board.width).toBe(g.board.height)
  expect(g.board.width).toBeGreaterThanOrEqual(minBoard)
  for (const b of [g.finish, g.home, g.leave]) expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44)
  expect(g.buttonHeight).toBeGreaterThanOrEqual(64)
  expect(g.matSize).toBeGreaterThanOrEqual(90)
})

test.each(SIZES)('%i×%i: 완주 자리는 도착점(윷판 오른쪽 아래) 바로 옆, 출발 대기는 그 오른쪽', (width, height, safe) => {
  const { board, home, finish, leave } = gameLayout({ width, height, safe })
  expect(finish.left - (board.left + board.width)).toBeLessThanOrEqual(6)
  expect(finish.top + finish.height).toBe(board.top + board.height)
  expect(home.left - (finish.left + finish.width)).toBeLessThanOrEqual(8)
  expect([home.top, home.width, home.height]).toEqual([finish.top, finish.width, finish.height])
  expect(finish.height).toBeGreaterThanOrEqual(98)
  expect(leave.left).toBe(finish.left)
})

test.each(SIZES)('%i×%i: 낙으로 나간 가락(나무판 너비의 1.12배까지)이 화면 밖으로 잘리지 않는다', (width, height, safe) => {
  const { panel, matSize } = gameLayout({ width, height, safe })
  const matLeft = panel.left + (panel.width - matSize) / 2
  expect(matLeft + matSize * 1.12).toBeLessThanOrEqual(width - (safe?.right ?? 0))
})
