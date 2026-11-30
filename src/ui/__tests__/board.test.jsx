// 윷판 화면 부품(Board.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Board from '../Board.jsx'
import { createGame } from '../../rules/game.js'
import { setPiece } from '../../rules/__tests__/helpers.js'

const draw = (props) => renderToStaticMarkup(<Board hitRadius={56} {...props} />)
const count = (html, re) => (html.match(re) ?? []).length

test('윷판은 나무 테두리까지만 그린다', () => {
  const html = draw({ state: createGame(['가', '나']) })
  expect(html).toContain('viewBox="-50 -50 700 700"')
  expect(html).not.toContain('>출발점<')
})

test('고를 수 있는 말에는 누르는 영역이 있다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  const html = draw({ state, clickablePieceIds: [0] })
  expect(count(html, /<circle[^>]*class="hit"/g)).toBe(1)
  expect(html).toMatch(/<circle[^>]*r="56"[^>]*class="hit"/)
})

test('고를 수 없는 말에는 누르는 영역이 없다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  expect(draw({ state })).not.toContain('class="hit"')
})

test('도착 칸에도 누르는 영역이 있다', () => {
  const targets = [{ key: '0', to: 8, finishes: false, stacks: false, resultLabel: '걸', label: '걸: 8번 칸으로 이동' }]
  expect(count(draw({ state: createGame(['가', '나']), targets }), /class="hit"/g)).toBe(1)
})

test('완주 후보는 판에 그리지 않는다', () => {
  const targets = [{ key: '0', to: null, finishes: true, stacks: false, resultLabel: '도', label: '도: 완주' }]
  expect(draw({ state: createGame(['가', '나']), targets })).not.toContain('class="target"')
})

test('완주 대기 글자는 판 안에 있다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'waiting', 0, [0, 19, 0])
  const text = draw({ state }).match(/<text[^>]*>완주 대기 중<\/text>/)[0]
  expect(Number(text.match(/ x="(\d+)"/)[1])).toBeLessThanOrEqual(640)
  expect(Number(text.match(/ y="(\d+)"/)[1])).toBeLessThanOrEqual(650)
  expect(text).toContain('text-anchor="end"')
})

test('맨 위 줄에서는 "업기" 글자가 칸 아래에 나와 잘리지 않는다', () => {
  const targets = [{ key: '0', to: 7, finishes: false, stacks: true, resultLabel: '개', label: '개: 7번 칸으로 이동' }]
  const text = draw({ state: createGame(['가', '나']), targets }).match(/<text[^>]*>업기<\/text>/)[0]
  expect(Number(text.match(/ y="(-?\d+)"/)[1])).toBeGreaterThanOrEqual(0)
})

test('움직일 수 있는 말마다 아우라 하나 (업힌 묶음도 하나), 다른 말에는 없다', () => {
  let s = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  s = setPiece(setPiece(setPiece(s, 1, 'board', 5, [0, 5]), 2, 'board', 9, [0, 9]), 4, 'board', 12, [0, 12])
  const html = draw({ state: s, clickablePieceIds: [0, 2] })
  expect(count(html, /class="aura"/g)).toBe(2)
  expect(html).not.toContain('piece-halo')
  expect(draw({ state: s })).not.toContain('class="aura')
})

test('말을 고르면 고른 말의 아우라만 켜진 채로 남는다', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5]), 1, 'board', 9, [0, 9])
  const html = draw({ state: s, selectedPieceId: 1 })
  expect(count(html, /class="aura on"/g)).toBe(1)
  expect(count(html, /class="aura"/g)).toBe(0)
})

test('아우라는 모든 말보다 먼저(뒤에) 그린다', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 4, 'board', 1, [0, 1]), 0, 'board', 9, [0, 9])
  const html = draw({ state: s, clickablePieceIds: [0] })
  expect(html.indexOf('class="aura"')).toBeLessThan(html.indexOf('class="piece'))
})
