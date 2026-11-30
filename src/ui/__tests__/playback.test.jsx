// 서버 모습들을 순서대로 보여 주는 방법(playback.js)과 움직이는 말 그리기 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { takeNext, hidePieces, sameMoment } from '../playback.js'
import Board from '../Board.jsx'
import { createGame, getGroupAt } from '../../rules/game.js'
import { setPiece } from '../../rules/__tests__/helpers.js'

const view = (throwSeq, moveSeq) => ({ throwSeq, state: { lastMove: moveSeq ? { seq: moveSeq } : null } })

test('던진 모습이면 굴리고, 옮긴 모습이면 움직이고, 둘 다 아니면 바로 보여 준다', () => {
  expect(takeNext([view(2, 1)], view(1, 1), false)).toEqual({ next: view(2, 1), anim: 'roll' })
  expect(takeNext([view(1, 1)], view(1, 0), false)).toEqual({ next: view(1, 1), anim: 'move' })
  expect(takeNext([view(1, 1)], view(1, 1), false)).toEqual({ next: view(1, 1), anim: null })
})

test('처음 들어오거나 이어하기로 돌아온 화면(같은 모습)은 마지막 이동을 다시 보여 주지 않는다', () => {
  const first = view(9, 5)
  expect(takeNext([first], first, false).anim).toBe(null)
})

test('기다리는 모습이 없으면 null', () => expect(takeNext([], view(0, 0), false)).toBe(null))

test('모습이 하나씩 꺼내진다', () => {
  const queue = [view(1, 0), view(1, 1)]
  takeNext(queue, view(0, 0), false)
  expect(queue).toHaveLength(1)
})

test('많이 밀렸거나 화면이 숨겨져 있으면 최신 모습으로 바로 맞춘다', () => {
  const many = [view(1, 0), view(1, 1), view(2, 1), view(2, 2)]
  expect(takeNext(many, view(0, 0), false)).toEqual({ next: view(2, 2), anim: null })
  expect(many).toEqual([])
  const hidden = [view(1, 0), view(1, 1)]
  expect(takeNext(hidden, view(0, 0), true)).toEqual({ next: view(1, 1), anim: null })
  expect(hidden).toEqual([])
})

test('움직이는 말은 판과 출발 대기에서 빼고, 원래 상태와 다른 말은 그대로 둔다', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 0, 'board', 8, [0, 8]), 4, 'board', 8, [0, 8])
  const hidden = hidePieces(s, [0, 1])
  expect(getGroupAt(hidden, 8).map((p) => p.id)).toEqual([4])
  expect(hidden.pieces.filter((p) => p.owner === 0 && p.status === 'home')).toHaveLength(2)
  expect(s.pieces[0].status).toBe('board')
  expect(hidePieces(s, [])).toBe(s)
})

test('움직이는 말을 지금 칸에 그리고, 업힌 말은 개수를 적는다', () => {
  const draw = (moving) => renderToStaticMarkup(<Board state={createGame(['가', '나'])} moving={moving} />)
  const html = draw({ owner: 1, count: 2, at: 22 })
  expect(html).toMatch(/class="moving-piece" style="transform:translate\(300px, ?300px\)"/)
  expect(html).toMatch(/<text[^>]*>2<\/text>/)
  expect(draw({ owner: 1, count: 1, at: 'exit' })).toContain('moving-piece')
  expect(draw(null)).not.toContain('moving-piece')
})

test('다른 사람이 끊기거나 돌아온 소식은 같은 순간으로 본다 (누르던 버튼과 고른 말이 풀리지 않게)', () => {
  const base = { throwSeq: 3, auto: false, seats: [1], state: { current: 0, phase: 'throw', lastMove: { seq: 2 } } }
  expect(sameMoment(base, { ...structuredClone(base), seats: [2] })).toBe(true)
  expect(sameMoment(base, { ...base, throwSeq: 4 })).toBe(false)
  expect(sameMoment(base, { ...base, auto: true })).toBe(false) // 시간 초과
  for (const change of [{ current: 1 }, { phase: 'move' }, { lastMove: { seq: 3 } }]) {
    expect(sameMoment(base, { ...base, state: { ...base.state, ...change } })).toBe(false)
  }
})
