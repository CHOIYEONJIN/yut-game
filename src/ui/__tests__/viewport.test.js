// 무조건 가로로 보여 주기(orient)와 화면 크기 지켜보기 자동 검사
import { test, expect, vi } from 'vitest'
import { orient, stageStyle, watchViewport, recheck } from '../useViewport.js'

const raw = (width, height, touch, safe = { top: 0, right: 0, bottom: 0, left: 0 }) => ({ width, height, touch, safe })

test.each([
  [390, 844, true, true],
  [844, 390, true, false],
  [768, 1024, true, true],
  [600, 900, false, false], // PC의 좁고 긴 창
  [1366, 768, false, false],
])('%i×%i 터치 %s → 돌려 그리기 %s', (width, height, touch, rotated) => {
  expect(orient(raw(width, height, touch), false).rotated).toBe(rotated)
})

test('세로로 든 휴대폰은 가로세로를 바꿔서 쓴다', () => {
  expect(orient(raw(390, 844, true), false)).toMatchObject({ width: 844, height: 390 })
})

test('돌려 그리면 노치도 함께 돈다 (휴대폰 위쪽 노치는 화면 왼쪽이 된다)', () => {
  const v = orient(raw(390, 844, true, { top: 47, right: 1, bottom: 34, left: 2 }), false)
  expect(v.safe).toEqual({ left: 47, top: 1, right: 34, bottom: 2 })
})

test('닉네임 입력처럼 폰 방향을 그대로 쓰는 화면에서는 돌리지 않는다', () => {
  expect(orient(raw(390, 844, true), true)).toMatchObject({ rotated: false, width: 390, height: 844 })
})

test('돌려 그리는 방법: 오른쪽으로 90도 돌리고 화면 너비만큼 옮긴다', () => {
  expect(stageStyle(orient(raw(390, 844, true), false))).toMatchObject({ width: 844, height: 390, transform: 'translateX(390px) rotate(90deg)' })
  expect(stageStyle(orient(raw(844, 390, true), false)).transform).toBeUndefined()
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

test('돌린 순간에는 옛 크기를 알려 주는 기기가 있어서, 조금 뒤에 몇 번 더 잰다', () => {
  vi.useFakeTimers()
  const update = vi.fn()
  const { run, stop } = recheck(update)
  run()
  expect(update).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(1000)
  expect(update).toHaveBeenCalledTimes(4)
  run()
  stop()
  vi.advanceTimersByTime(1000)
  expect(update).toHaveBeenCalledTimes(5)
  vi.useRealTimers()
})
