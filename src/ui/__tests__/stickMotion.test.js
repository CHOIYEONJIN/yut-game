// 윷가락 굴림 움직임(stickMotion.js) 자동 검사
import { test, expect } from 'vitest'
import { makeThrow, stickPose, STYLES } from '../stickMotion.js'
import { seededRandom } from '../../rules/__tests__/helpers.js'

// 0~1 사이를 n칸으로 나눠 모습을 모은다
const poses = (motion, finalFlat, n = 200, from) =>
  Array.from({ length: n + 1 }, (_, i) => stickPose(motion, i / n, finalFlat, from))

// 멈춘 모습인지 (제자리, 똑바로, 원래 크기)
function expectRest(pose, finalFlat) {
  expect(pose.flat).toBe(finalFlat)
  expect(pose.x).toBeCloseTo(0)
  expect(pose.y).toBeCloseTo(0)
  expect(pose.rotate).toBeCloseTo(0)
  expect(Math.cos(pose.angle)).toBeCloseTo(finalFlat ? 1 : -1) // 배면 배가, 등이면 등이 정면
  expect(Math.sin(pose.pitch)).toBeCloseTo(0) // 누워 있다
  expect(pose.lift).toBeCloseTo(1)
  expect(pose.shadowX).toBeCloseTo(0)
  expect(pose.shadowY).toBeCloseTo(0)
}

test('끝(t = 1)에는 어떤 움직임이든 결과 면으로, 제자리에, 똑바로 멈춘다', () => {
  const random = seededRandom(7)
  for (let i = 0; i < 100; i++) {
    const motion = makeThrow(random)
    for (const finalFlat of [true, false]) expectRest(stickPose(motion, 1, finalFlat, { x: 40, y: 10 }), finalFlat)
  }
})

test('가락마다 움직임 성격(구르기 / 재주넘기 / 미끄러지기)이 섞여서 나온다', () => {
  const random = seededRandom(1)
  const styles = new Set(Array.from({ length: 30 }, () => makeThrow(random).style))
  expect([...styles].sort()).toEqual([...STYLES].sort())
})

test('던지면 한 묶음(from)에서 출발해, 공중에 뜨면 커 보이고 그림자와 벌어진다', () => {
  const motion = makeThrow(seededRandom(11))
  const from = { x: 60, y: 30 }
  const start = stickPose(motion, 0, true, from)
  expect(Math.abs(start.x - from.x)).toBeLessThan(15)
  const all = poses(motion, true, 200, from)
  expect(Math.max(...all.map((p) => p.lift))).toBeGreaterThan(1.12)
  // 가장 높이 떴을 때 가락(y)이 그림자(shadowY)보다 위에 있다
  const high = all.reduce((a, b) => (b.lift > a.lift ? b : a))
  expect(high.y).toBeLessThan(high.shadowY - 20)
})

test('굴러가는 도중에는 앞뒤가 뒤집혀서 결과와 다른 면도 보인다', () => {
  const random = seededRandom(3)
  for (let i = 0; i < 20; i++) {
    const seen = new Set(poses(makeThrow(random), true).map((p) => p.flat))
    expect([...seen].sort()).toEqual([false, true])
  }
})

test('구르기는 옆으로 서고(각도), 재주넘기는 세워진다(길이가 짧아진다)', () => {
  const random = seededRandom(21)
  const roll = Array.from({ length: 60 }, () => makeThrow(random)).find((m) => m.style === 'roll')
  const tumble = Array.from({ length: 60 }, () => makeThrow(random)).find((m) => m.style === 'tumble')
  expect(Math.min(...poses(roll, true).map((p) => Math.abs(Math.cos(p.angle))))).toBeLessThan(0.3)
  expect(Math.min(...poses(tumble, true).map((p) => Math.abs(Math.cos(p.pitch))))).toBeLessThan(0.4)
})

test('구르기는 바닥에 닿은 뒤에도 옆으로 굴러가다 멈춘다', () => {
  const random = seededRandom(5)
  const roll = Array.from({ length: 60 }, () => makeThrow(random)).find((m) => m.style === 'roll')
  // 바닥에 처음 닿는 순간에는 멈출 자리에서 옆으로 떨어져 있고, 그 뒤 구르면서 옆으로 서는 순간이 있다
  const landT = roll.delay + roll.air * (1 - roll.delay)
  expect(Math.abs(stickPose(roll, landT, true).x)).toBeGreaterThan(8)
  const after = Array.from({ length: 50 }, (_, i) => stickPose(roll, landT + ((1 - landT) * i) / 50, true))
  expect(Math.min(...after.map((p) => Math.abs(Math.cos(p.angle))))).toBeLessThan(0.3)
})

// 오뚜기 장면: 등으로 떨어져 배가 보이는 채로 흔들리다가, 아슬아슬하게 넘어가서 등이 보이며 멈춘다
test('오뚜기 가락은 착지 뒤 한동안 배가 보이다가, 마지막에는 등으로 넘어가 제자리에 멈춘다', () => {
  const random = seededRandom(5)
  for (let i = 0; i < 30; i++) {
    const motion = makeThrow(random, { wobble: true, flight: 0.6 })
    expect(stickPose(motion, 0.65, false).flat).toBe(true)
    expectRest(stickPose(motion, 1, false), false)
  }
})

test('오뚜기 가락은 흔들리는 동안 좌우로 기울어진다', () => {
  const motion = makeThrow(seededRandom(9), { wobble: true, flight: 0.6 })
  const facing = Array.from({ length: 31 }, (_, i) => Math.abs(Math.cos(stickPose(motion, 0.62 + i / 100, false).angle)))
  expect(Math.min(...facing)).toBeLessThan(0.8)
})
