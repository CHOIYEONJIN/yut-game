// 첫 누름에 전체화면으로 바꾸기(fullscreen.js) 자동 검사
import { test, expect, vi } from 'vitest'
import { createFullscreen } from '../fullscreen.js'

function setup({ touch = true, standalone = false, fail = false, supported = true, lockFails = false } = {}) {
  const request = vi.fn(async () => { if (fail) throw new Error('막힘') })
  const lock = vi.fn(async () => { if (lockFails) throw new Error('못 잠금') })
  const doc = { documentElement: supported ? { requestFullscreen: request } : {}, fullscreenElement: null }
  const win = { document: doc, screen: { orientation: { lock } }, matchMedia: (q) => ({ matches: q.includes('coarse') ? touch : standalone }) }
  return { tap: createFullscreen(win), request, lock }
}
const target = (inside) => ({ closest: () => (inside ? {} : null) })

test('휴대폰에서 처음 누르면 전체화면과 가로 잠금을 건다', async () => {
  const { tap, request, lock } = setup()
  await tap(target())
  expect(request).toHaveBeenCalledTimes(1)
  expect(lock).toHaveBeenCalledWith('landscape')
})

test('한 번 성공한 뒤에는 사용자가 전체화면을 나가도 다시 강요하지 않는다', async () => {
  const { tap, request } = setup()
  await tap(target())
  await tap(target())
  expect(request).toHaveBeenCalledTimes(1)
})

test('거절당하면 다음 누름에 다시 해 보되 세 번까지만', async () => {
  const { tap, request, lock } = setup({ fail: true })
  for (let i = 0; i < 6; i++) await tap(target())
  expect(request).toHaveBeenCalledTimes(3)
  expect(lock).not.toHaveBeenCalled()
})

test.each([
  ['PC', { touch: false }],
  ['홈 화면에서 연 앱', { standalone: true }],
  ['전체화면이 없는 기기(아이폰)', { supported: false }],
])('%s에서는 아무것도 하지 않고 오류도 없다', async (_, options) => {
  const { tap, request, lock } = setup(options)
  await tap(target())
  expect(request).not.toHaveBeenCalled()
  expect(lock).not.toHaveBeenCalled()
})

test('글자 넣는 칸이나 로그인 버튼을 누를 때는 건드리지 않는다', async () => {
  const { tap, request } = setup()
  await tap(target(true))
  expect(request).not.toHaveBeenCalled()
})

test('가로 잠금이 안 되는 기기에서도 오류가 나지 않는다', async () => {
  const { tap } = setup({ lockFails: true })
  await expect(tap(target())).resolves.toBeUndefined()
})
