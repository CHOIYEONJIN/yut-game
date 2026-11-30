// 회전 안내를 띄울지(needsRotate) 자동 검사
import { test, expect } from 'vitest'
import { needsRotate } from '../useViewport.js'

test.each([
  [390, 844, true, true],
  [844, 390, true, false],
  [768, 1024, true, true],
  [600, 900, false, false], // PC의 좁고 긴 창
  [1366, 768, false, false],
])('%i×%i 터치 %s → 회전 안내 %s', (width, height, touch, expected) => {
  expect(needsRotate({ width, height, touch })).toBe(expected)
})
