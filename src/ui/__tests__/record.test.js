// 대기실 승률 글자(record.js) 검사
import { test, expect } from 'vitest'
import { recordLabel } from '../record.js'

test('아직 모르거나 컴퓨터 자리면 빈 글자', () => {
  expect(recordLabel(undefined)).toBe('')
  expect(recordLabel(null)).toBe('')
})

test('손님', () => {
  expect(recordLabel({ guest: true })).toBe('손님')
})

test('기록이 아직 없으면 첫 게임', () => {
  expect(recordLabel({ wins: 0, losses: 0 })).toBe('첫 게임')
})

test('승률은 반올림한 정수 %와 승·패 수', () => {
  expect(recordLabel({ wins: 8, losses: 5 })).toBe('승률 62% (8승 5패)')
  expect(recordLabel({ wins: 1, losses: 2 })).toBe('승률 33% (1승 2패)')
  expect(recordLabel({ wins: 0, losses: 3 })).toBe('승률 0% (0승 3패)')
})
