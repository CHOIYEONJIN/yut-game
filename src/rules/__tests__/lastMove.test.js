// 마지막 이동 기록(lastMove)과 이동 연출(motion.js) 자동 검사
import { test, expect } from 'vitest'
import { createGame, applyMove, getLegalMoves, throwYut } from '../game.js'
import { moveFrames, moveMs, STEP_MS, MOVE_END_MS } from '../motion.js'
import { setPiece, withPool, fixedRandom } from './helpers.js'

const game = () => createGame(['가', '나'])
// pieceId의 첫 번째 가능한 이동(길을 정했으면 그 길)을 둔다
const go = (s, pieceId, route) => applyMove(s, getLegalMoves(s).find((m) => m.pieceId === pieceId && (route === undefined || m.route === route)))

test('처음에는 이동 기록이 없다', () => expect(game().lastMove).toBe(null))

test('새 말: 출발 칸에서 시작해 지나간 칸이 모두 남는다', () => {
  expect(go(withPool(game(), ['geol']), 0).lastMove).toEqual({ seq: 1, owner: 0, pieceIds: [0], from: 0, path: [1, 2, 3], finishes: false, caught: [] })
})

test.each([
  ['shortcut', [20, 21, 22]],
  ['outer', [6, 7, 8]],
])('5번 칸에서 %s', (route, path) => {
  const s = withPool(setPiece(game(), 0, 'board', 5, [0, 5]), ['geol'])
  expect(go(s, 0, route).lastMove).toMatchObject({ from: 5, path })
})

test.each([
  ['exit', [27, 28, 0]],
  ['cross', [23, 24, 15]],
])('중앙에서 %s', (route, path) => {
  const s = withPool(setPiece(game(), 0, 'board', 22, [0, 5, 20, 21, 22]), ['geol'])
  expect(go(s, 0, route).lastMove).toMatchObject({ from: 22, path, finishes: false })
})

test('빽도는 온 길 한 칸', () => {
  const s = withPool(setPiece(game(), 0, 'board', 15, [0, 24, 15]), ['backdo'])
  expect(go(s, 0).lastMove).toMatchObject({ from: 15, path: [24], finishes: false })
})

test('완주: 출발점까지의 칸이 남고 finishes가 참', () => {
  const s = withPool(setPiece(game(), 0, 'board', 18, [0, 18]), ['yut'])
  expect(go(s, 0).lastMove).toMatchObject({ from: 18, path: [19, 0], finishes: true })
})

test('완주 대기 말의 완주는 지나간 칸 없이', () => {
  const s = withPool(setPiece(game(), 0, 'waiting', 0, [0, 19, 0]), ['do'])
  expect(go(s, 0).lastMove).toMatchObject({ from: 0, path: [], finishes: true })
})

test('업힌 말은 함께, 잡힌 말도 남는다', () => {
  let s = setPiece(setPiece(game(), 0, 'board', 6, [0, 6]), 1, 'board', 6, [0, 6])
  s = setPiece(setPiece(s, 4, 'board', 8, [0, 8]), 5, 'board', 8, [0, 8])
  expect(go(withPool(s, ['gae']), 0).lastMove).toMatchObject({ pieceIds: [0, 1], caught: [4, 5] })
})

test('도착한 칸에 있던 내 말은 움직인 말이 아니다', () => {
  const s = setPiece(setPiece(game(), 0, 'board', 6, [0, 6]), 1, 'board', 8, [0, 8])
  expect(go(withPool(s, ['gae']), 0).lastMove.pieceIds).toEqual([0])
})

test('번호는 이동할 때마다 1씩 늘고, 던질 때는 그대로다', () => {
  const a = go(withPool(game(), ['do']), 0)
  expect(throwYut(a, fixedRandom('gae')).lastMove.seq).toBe(1)
  expect(go(withPool(a, ['do']), 4).lastMove.seq).toBe(2)
})

test('이동 연출: 선 칸의 순서와 걸리는 시간', () => {
  expect(moveFrames({ from: 5, path: [20, 21], finishes: false })).toEqual([5, 20, 21])
  expect(moveFrames({ from: 18, path: [19, 0], finishes: true })).toEqual([18, 19, 0, 'exit'])
  expect(moveFrames({ from: 0, path: [], finishes: true })).toEqual([0, 'exit'])
  expect(moveMs({ from: 5, path: [20, 21], finishes: false })).toBe(2 * STEP_MS + MOVE_END_MS)
  expect(moveMs({ from: 18, path: [19, 0], finishes: true })).toBe(3 * STEP_MS + MOVE_END_MS)
  expect(STEP_MS).toBe(300)
})
