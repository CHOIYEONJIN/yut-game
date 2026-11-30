// 회전 안내를 띄울지(needsRotate) 자동 검사
import { test, expect, vi } from 'vitest'
import { needsRotate, watchViewport } from '../useViewport.js'

test.each([
  [390, 844, true, true],
  [844, 390, true, false],
  [768, 1024, true, true],
  [600, 900, false, false], // PC의 좁고 긴 창
  [1366, 768, false, false],
])('%i×%i 터치 %s → 회전 안내 %s', (width, height, touch, expected) => {
  expect(needsRotate({ width, height, touch })).toBe(expected)
})

test('크기, 방향, 터치 여부가 바뀌면 알려 주고, 그만 보면 더 알려 주지 않는다', () => {
  const win = new EventTarget()
  const media = new EventTarget()
  win.matchMedia = () => media
  const update = vi.fn()
  const stop = watchViewport(update, win)
  win.dispatchEvent(new Event('resize'))
  win.dispatchEvent(new Event('orientationchange'))
  media.dispatchEvent(new Event('change'))
  expect(update).toHaveBeenCalledTimes(3)
  stop()
  win.dispatchEvent(new Event('resize'))
  media.dispatchEvent(new Event('change'))
  expect(update).toHaveBeenCalledTimes(3)
})
