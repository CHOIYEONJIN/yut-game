// 던지기 버튼을 누르고 있기(hold.js) 자동 검사
import { test, expect, vi } from 'vitest'
import { createHold } from '../hold.js'

function setup() {
  const onThrow = vi.fn()
  const onChange = vi.fn()
  return { hold: createHold({ onThrow, onChange }), onThrow, onChange }
}

test('누르면 게이지가 시작되고, 떼면 던지고 게이지가 멈춘다', () => {
  const { hold, onThrow, onChange } = setup()
  hold.press(1)
  expect(onChange.mock.calls).toEqual([[true]])
  expect(onThrow).not.toHaveBeenCalled()
  hold.release(1)
  expect(onThrow).toHaveBeenCalledTimes(1)
  expect(onChange.mock.calls).toEqual([[true], [false]])
})

test('던질 때 게이지 값은 아무것도 넘기지 않는다 (확률에 영향이 없게)', () => {
  const { hold, onThrow } = setup()
  hold.press(1)
  hold.release(1)
  expect(onThrow.mock.calls[0]).toEqual([])
})

test('끊기면(전화, 창 전환, 시간 초과) 던지지 않고, 그 뒤에 떼도 던지지 않는다', () => {
  const { hold, onThrow, onChange } = setup()
  hold.press(1)
  hold.cancel()
  hold.release(1)
  expect(onThrow).not.toHaveBeenCalled()
  expect(onChange.mock.calls).toEqual([[true], [false]])
})

test('누르지 않았는데 떼거나 끊기면 아무 일도 없다', () => {
  const { hold, onThrow, onChange } = setup()
  hold.release(1)
  hold.cancel()
  expect(onThrow).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
})

test('두 번째 손가락은 무시한다', () => {
  const { hold, onThrow, onChange } = setup()
  hold.press(1)
  hold.press(2)
  hold.release(2)
  expect(onThrow).not.toHaveBeenCalled()
  hold.release(1)
  expect(onThrow).toHaveBeenCalledTimes(1)
  expect(onChange).toHaveBeenCalledTimes(2)
})

test('키보드를 누르고 있어 press가 되풀이되어도 한 번만 시작한다', () => {
  const { hold, onChange } = setup()
  hold.press('key')
  hold.press('key')
  expect(onChange).toHaveBeenCalledTimes(1)
})
