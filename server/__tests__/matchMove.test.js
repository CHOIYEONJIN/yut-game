// 말이 한 칸씩 움직이는 동안 서버가 기다리는지 검사 (가짜 시계)
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { createMatch } from '../match.js'
import { createGame } from '../../src/rules/game.js'
import { repeatRandom, setPiece, withPool } from '../../src/rules/__tests__/helpers.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const human = (id) => ({ playerId: id, name: id, kind: 'human' })
const BOT = { playerId: null, name: '컴퓨터1', kind: 'bot' }
const DO = { type: 'move', move: { resultIndex: 0, pieceId: 0, route: null } }

function setup(seats, initialState) {
  const ends = []
  const match = createMatch({ seats, initialState, random: repeatRandom('do'), onEnd: (e) => ends.push(e) })
  match.start()
  return { match, ends }
}
// 새 말로 걸(3칸): 이동 연출 3 × 300 + 300 = 1200ms
const geol = () => withPool(createGame(['a', 'b']), ['geol'])
// 마지막 말이 걸로 완주(19 → 0 → 판 밖): 2 × 300 + 300 = 900ms
function almostWon() {
  let s = createGame(['a', 'b'])
  for (const id of [1, 2, 3]) s = setPiece(s, id, 'done')
  return withPool(setPiece(s, 0, 'board', 19, [0, 19]), ['geol'])
}

test('사람이 옮긴 뒤 컴퓨터는 이동이 끝나고 1초 뒤에 던진다', () => {
  const { match } = setup([human('a'), BOT], geol())
  expect(match.act('a', DO)).toBe(true)
  vi.advanceTimersByTime(2199)
  expect(match.view().throwSeq).toBe(0)
  vi.advanceTimersByTime(1)
  expect(match.view().throwSeq).toBe(1)
})

test('다음 사람의 30초는 이동이 끝난 뒤부터 센다', () => {
  const { match } = setup([human('a'), human('b')], geol())
  match.act('a', DO)
  vi.advanceTimersByTime(31199)
  expect(match.view().auto).toBe(false)
  vi.advanceTimersByTime(1)
  expect(match.view().auto).toBe(true)
})

test('움직이는 동안 다음 사람이 끊겨도, 컴퓨터는 이동이 끝난 뒤에 대신 둔다', () => {
  const { match } = setup([human('a'), human('b')], geol())
  match.act('a', DO)
  vi.advanceTimersByTime(200)
  match.setConnected('b', false)
  vi.advanceTimersByTime(1999) // 이동이 1000ms 남았다 + 생각 1000ms
  expect(match.view().throwSeq).toBe(0)
  vi.advanceTimersByTime(1)
  expect(match.view().throwSeq).toBe(1)
})

test('이긴 이동은 다 보여 준 뒤(이동 900 + 여유 600)에 끝을 알린다', () => {
  const { match, ends } = setup([human('a'), human('b')], almostWon())
  match.act('a', DO)
  expect(match.view().state.winner).toBe(0)
  vi.advanceTimersByTime(1499)
  expect(ends).toEqual([])
  vi.advanceTimersByTime(1)
  expect(ends).toEqual([{ winner: 0 }])
})

test('끝을 알리기 전에 이긴 사람이 나가거나 끊겨도 승자와 자리는 바뀌지 않고 한 번만 알린다', () => {
  const { match, ends } = setup([human('a'), human('b')], almostWon())
  match.act('a', DO)
  match.leave('a')
  match.setConnected('b', false)
  expect(match.view().seats.map((s) => s.status)).toEqual(['playing', 'playing'])
  vi.advanceTimersByTime(100000)
  expect(ends).toEqual([{ winner: 0 }])
})

test('서버를 멈추면 미뤄 둔 끝 알림도 나오지 않는다', () => {
  const { match, ends } = setup([human('a'), human('b')], almostWon())
  match.act('a', DO)
  match.stop()
  vi.advanceTimersByTime(100000)
  expect(ends).toEqual([])
})

test('움직인 것이 없으면 기다리지 않는다 (옮기기 전에 나가면 컴퓨터가 1초 뒤 대신 옮긴다)', () => {
  const { match } = setup([human('a'), human('b')], geol())
  match.leave('a')
  vi.advanceTimersByTime(999)
  expect(match.view().state.lastMove).toBe(null)
  vi.advanceTimersByTime(1)
  expect(match.view().state.lastMove.seq).toBe(1)
})
