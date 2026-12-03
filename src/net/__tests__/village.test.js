// 맵(눈꽃마을) 안에서 열렸는지 알아내고 맵에 신호 보내기(village.js) 자동 검사
import { test, expect, vi } from 'vitest'
import { isInVillage, sendToVillage, exitToVillage, askOrientation } from '../village.js'

// 가짜 창: inside가 true면 맵 안(부모 창이 따로 있음), false면 주소로 바로 연 창(부모 = 자기 자신)
const fakeWin = (inside) => {
  const parent = { postMessage: vi.fn() }
  const win = { location: { origin: 'https://snowy-newyear.github.io' } }
  win.parent = inside ? parent : win
  return { win, parent }
}

test('맵 안(iframe)이면 true, 바로 열면 false', () => {
  expect(isInVillage(fakeWin(true).win)).toBe(true)
  expect(isInVillage(fakeWin(false).win)).toBe(false)
})

test('나가기 신호는 sv:1 모양으로 같은 주소에만 보낸다', () => {
  const { win, parent } = fakeWin(true)
  exitToVillage(win)
  expect(parent.postMessage).toHaveBeenCalledWith({ sv: 1, type: 'exit' }, 'https://snowy-newyear.github.io')
})

test('가로 신호', () => {
  const { win, parent } = fakeWin(true)
  askOrientation('landscape', win)
  expect(parent.postMessage).toHaveBeenCalledWith({ sv: 1, type: 'orient', value: 'landscape' }, 'https://snowy-newyear.github.io')
})

test('맵 밖이면 아무 신호도 보내지 않는다', () => {
  const { win } = fakeWin(false)
  win.postMessage = vi.fn()
  sendToVillage({ type: 'exit' }, win)
  expect(win.postMessage).not.toHaveBeenCalled()
})
