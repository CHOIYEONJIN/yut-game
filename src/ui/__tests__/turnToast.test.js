// "내 차례예요!"를 띄울지(shouldAnnounce) 자동 검사
import { test, expect } from 'vitest'
import { shouldAnnounce } from '../turnToast.js'

const at = (current, extra = {}) => ({ current, phase: 'throw', auto: false, ...extra })

test('차례가 나에게 넘어오면 띄운다', () => expect(shouldAnnounce(0, at(1), 1)).toBe(true))
test('게임이 내 차례로 시작하면 띄운다', () => expect(shouldAnnounce(null, at(1), 1)).toBe(true))
test('윷·모·잡기로 한 번 더 던질 때(차례가 그대로)는 띄우지 않는다', () => expect(shouldAnnounce(1, at(1), 1)).toBe(false))
test('다른 사람 차례에는 띄우지 않는다', () => expect(shouldAnnounce(1, at(0), 1)).toBe(false))
test('자동 진행 중이거나 게임이 끝났으면 띄우지 않는다', () => {
  expect(shouldAnnounce(0, at(1, { auto: true }), 1)).toBe(false)
  expect(shouldAnnounce(0, at(1, { phase: 'over' }), 1)).toBe(false)
})
