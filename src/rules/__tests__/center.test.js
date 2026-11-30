// 중앙 칸에 멈춘 뒤 길 고르기 (2단계) 자동 검사
import { describe, test, expect } from 'vitest'
import { createGame, getLegalMoves, applyMove } from '../game.js'
import { setPiece, withPool } from './helpers.js'

const FROM5 = [0, 5, 20, 21, 22]
const FROM10 = [0, 10, 25, 26, 22]
const at22 = (history, pool = ['gae']) => withPool(setPiece(createGame(['가', '나']), 0, 'board', 22, history), pool)
const move = (s, route, resultIndex = 0) => applyMove(s, { resultIndex, pieceId: 0, route })

describe.each([['5번 쪽', FROM5], ['10번 쪽', FROM10]])('%s에서 온 말', (_, history) => {
  test('두 길을 모두 고를 수 있다', () => {
    const mine = getLegalMoves(at22(history)).filter((m) => m.pieceId === 0)
    expect(mine.map((m) => [m.route, m.to])).toEqual([['exit', 28], ['cross', 24]])
  })

  test('왼쪽 아래 길로 간 뒤의 빽도는 온 길로 한 칸', () => {
    const s = move(at22(history, ['gae', 'backdo']), 'cross')
    expect(s.pieces[0].pos).toBe(24)
    expect(move(s, null).pieces[0].pos).toBe(23)
  })

  test('중앙에서 빽도는 길을 고르지 않고 온 길로 한 칸', () => {
    const mine = getLegalMoves(at22(history, ['backdo'])).filter((m) => m.pieceId === 0)
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ route: null, to: history[history.length - 2] })
  })
})

test('길 이름이 없거나 틀리면 움직이지 않는다', () => {
  const s = at22(FROM5)
  for (const route of [null, undefined, 'shortcut', 'outer', 'exit2']) expect(move(s, route)).toBe(s)
})

test('업힌 말은 고른 길로 함께 간다', () => {
  const s = move(setPiece(at22(FROM5, ['gae', 'do']), 1, 'board', 22, FROM5), 'cross')
  expect([s.pieces[0].pos, s.pieces[1].pos]).toEqual([24, 24])
})

test('왼쪽 아래 길에서 상대를 잡으면 한 번 더 던진다', () => {
  const s = move(setPiece(at22(FROM10), 4, 'board', 24, [0, 24]), 'cross')
  expect(s.pieces[4].status).toBe('home')
  expect([s.phase, s.current]).toEqual(['throw', 0])
})

test('출구 쪽: 걸이면 완주 대기, 윷이면 완주', () => {
  expect(move(at22(FROM5, ['geol']), 'exit').pieces[0].status).toBe('waiting')
  expect(move(at22(FROM5, ['yut']), 'exit').pieces[0].status).toBe('done')
})
