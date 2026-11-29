// 한 판의 승·패 정하기(results.js) 검사
import { test, expect } from 'vitest'
import { matchResults } from '../results.js'

const human = (userId, status = 'playing') => ({ kind: 'human', userId, status })
const bot = () => ({ kind: 'bot', userId: null, status: 'bot' })

test('사람 2명: 우승자는 승, 다른 사람은 패', () => {
  expect(matchResults({ seats: [human('a'), human('b'), bot(), bot()], winner: 1 })).toEqual([
    { userId: 'a', won: false },
    { userId: 'b', won: true },
  ])
})

test('사람 1명 + 컴퓨터만인 판은 기록하지 않는다', () => {
  expect(matchResults({ seats: [human('a'), bot(), bot(), bot()], winner: 0 })).toEqual([])
})

test('우승자가 없으면 기록하지 않는다', () => {
  expect(matchResults({ seats: [human('a'), human('b')], winner: null })).toEqual([])
})

test('손님(userId 없음)은 기록하지 않지만 사람 수에는 들어간다', () => {
  expect(matchResults({ seats: [human('a'), human(null)], winner: 0 })).toEqual([{ userId: 'a', won: true }])
})

test('게임 나가기 한 자리가 이겨도 그 사람은 패', () => {
  expect(matchResults({ seats: [human('a', 'left'), human('b')], winner: 0 })).toEqual([
    { userId: 'a', won: false },
    { userId: 'b', won: false },
  ])
})

test('잠깐 끊겼던 사람(away)이 이기면 승', () => {
  expect(matchResults({ seats: [human('a', 'away'), human('b')], winner: 0 })[0]).toEqual({ userId: 'a', won: true })
})

test('컴퓨터 자리가 이기면 사람은 모두 패', () => {
  expect(matchResults({ seats: [human('a'), human('b'), bot()], winner: 2 }).map((r) => r.won)).toEqual([false, false])
})
