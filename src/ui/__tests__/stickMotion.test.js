// 윷가락 굴림 움직임(stickMotion.js) 자동 검사
import { test, expect } from 'vitest'
import { makeThrow, stickPose } from '../stickMotion.js'
import { seededRandom } from '../../rules/__tests__/helpers.js'

test('끝(t = 1)에는 항상 결과 면으로, 제자리에, 똑바로 멈춘다', () => {
  const random = seededRandom(7)
  for (let i = 0; i < 50; i++) {
    const motion = makeThrow(random)
    for (const finalFlat of [true, false]) {
      const pose = stickPose(motion, 1, finalFlat)
      expect(pose.flat).toBe(finalFlat)
      expect(pose.x).toBeCloseTo(0)
      expect(pose.y).toBeCloseTo(0)
      expect(pose.rotate).toBeCloseTo(0)
      expect(pose.scaleX).toBeCloseTo(1)
    }
  }
})

test('굴러가는 도중에는 앞뒤가 뒤집혀서 결과와 다른 면도 보인다', () => {
  const motion = makeThrow(seededRandom(3))
  const seen = new Set()
  for (let t = 0; t <= 1; t += 0.01) seen.add(stickPose(motion, t, true).flat)
  expect([...seen].sort()).toEqual([false, true])
})

test('시작할 때는 멈출 자리에서 떨어져 있고, 공중에 떠오른다', () => {
  const motion = makeThrow(seededRandom(11))
  expect(Math.abs(stickPose(motion, 0, true).x)).toBeGreaterThan(20)
  const highest = Math.min(...Array.from({ length: 101 }, (_, i) => stickPose(motion, i / 100, true).y))
  expect(highest).toBeLessThan(-20) // 위로 (y가 작을수록 위)
})

// 오뚜기 장면: 등으로 떨어져 배가 보이는 채로 흔들리다가, 아슬아슬하게 넘어가서 등이 보이며 멈춘다
test('오뚜기 가락은 착지 뒤 한동안 배가 보이다가, 마지막에는 등으로 넘어가 제자리에 멈춘다', () => {
  const random = seededRandom(5)
  for (let i = 0; i < 30; i++) {
    const motion = makeThrow(random, { wobble: true })
    // 착지 직후(절반 조금 지나서)에는 배가 보인다
    expect(stickPose(motion, 0.55, false).flat).toBe(true)
    // 끝에는 결과(등)로, 제자리에, 똑바로
    const end = stickPose(motion, 1, false)
    expect(end.flat).toBe(false)
    expect(end.x).toBeCloseTo(0)
    expect(end.y).toBeCloseTo(0)
    expect(end.rotate).toBeCloseTo(0)
    expect(end.scaleX).toBeCloseTo(1)
  }
})

test('오뚜기 가락은 흔들리는 동안 좌우로 기울어진다 (납작해졌다 펴졌다 한다)', () => {
  const motion = makeThrow(seededRandom(9), { wobble: true })
  const widths = Array.from({ length: 41 }, (_, i) => stickPose(motion, 0.5 + i / 100, false).scaleX)
  expect(Math.min(...widths)).toBeLessThan(0.9)
})
