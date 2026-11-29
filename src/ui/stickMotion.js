// 윷가락이 던져져서 굴러가는 움직임 계산 (그림은 YutSticks.jsx가 그린다)
// 가락마다 날아가는 방향, 높이, 도는 양, 뒤집히는 횟수를 무작위로 정하고,
// 시간(t: 0 → 1)에 따라 지금 어디에 어떤 모습으로 있는지를 계산한다.
// 마지막(t = 1)에는 반드시 서버가 정한 결과 모습으로 멈춘다.
//
// 오뚜기 장면(wobble): 결과가 등인 가락이 가끔 둥근 등으로 떨어져서(그래서 배가 보이는 채로)
// 오뚜기처럼 좌우로 흔들리다가, 아슬아슬하게 넘어가 등이 보이며 멈춘다.
// 이 가락은 시간의 앞 절반 동안 날고, 뒤 절반 동안 흔들리다 넘어간다.

// 오뚜기 가락이 날아가는 데 쓰는 시간 비율 (나머지는 흔들리다 넘어가는 시간)
export const WOBBLE_FLIGHT = 0.5

// 가락 하나의 움직임 정하기 (random: 0~1 사이 숫자를 주는 함수)
export function makeThrow(random = Math.random, { wobble = false } = {}) {
  const pick = (min, max) => min + random() * (max - min)
  const sign = () => (random() < 0.5 ? -1 : 1)
  const motion = {
    delay: pick(0, 0.12), // 손에서 떠나는 때가 가락마다 조금씩 다르다 (전체 시간에 대한 비율)
    startX: sign() * pick(25, 60), // 시작할 때 좌우로 얼마나 떨어져 있는지 (px)
    startY: pick(-15, 25), // 시작할 때 위아래로 얼마나 떨어져 있는지 (px)
    height: pick(45, 75), // 얼마나 높이 튀어 오르는지 (px)
    spin: sign() * pick(300, 680), // 공중에서 빙글빙글 도는 양 (도)
    flips: 3 + Math.floor(random() * 4), // 공중에서 앞뒤로 뒤집히는 횟수 (3~6번)
    wobble: null,
  }
  if (wobble) {
    const dir = sign() // 어느 쪽으로 넘어가는지
    motion.wobble = {
      dir,
      sway: pick(0.7, 0.95), // 흔들릴 때 기우는 정도 (라디안, 약 40~55도)
      landX: -dir * 8, // 넘어가면서 옆으로 굴러갈 만큼 반대쪽에 떨어진다 (px)
    }
  }
  return motion
}

// 처음엔 빠르고 끝에서 천천히 멈추는 속도 / 처음엔 천천히, 끝에서 빠르게
const easeOut = (x) => 1 - (1 - x) ** 3
const easeIn = (x) => x ** 3

// t(0~1) 시점의 모습: { x, y, rotate, scaleX, flat }
// - x, y, rotate: 멈출 자리에서 얼마나 떨어져 있는지 / 얼마나 더 돌아가 있는지
// - scaleX: 가로로 얼마나 납작한지 (0에 가까우면 옆면이 보이며 뒤집히는 중)
// - flat: 지금 배(평평한 면)가 보이는지
// from: 시작 위치를 더 옮기고 싶을 때 (낙: 멍석 안에서 출발해 바깥으로 날아가도록)
export function stickPose(motion, t, finalFlat, from = { x: 0, y: 0 }) {
  // 오뚜기 장면은 결과가 등일 때만 할 수 있다 (배가 보이다가 등으로 넘어가므로)
  if (motion.wobble && !finalFlat) {
    if (t < WOBBLE_FLIGHT) {
      // 날아가는 동안: 배가 보이는 채로, 옆으로 조금 비켜난 자리에 떨어진다
      return flightPose(motion, t / WOBBLE_FLIGHT, true, from, motion.wobble.landX)
    }
    return wobblePose(motion.wobble, (t - WOBBLE_FLIGHT) / (1 - WOBBLE_FLIGHT))
  }
  return flightPose(motion, t, finalFlat, from, 0)
}

// 날아가는 모습. landX: 멈출 자리 대신 옆으로 이만큼 떨어진 곳에 내려앉는다
function flightPose(motion, t, finalFlat, from, landX) {
  const u = Math.min(1, Math.max(0, (t - motion.delay) / (1 - motion.delay)))
  const e = easeOut(u)

  // 위아래: 크게 한 번 튀어 올랐다가 떨어지고(0~80%), 바닥에서 한 번 작게 통 튄다(80~100%)
  let hop
  if (u < 0.8) {
    const a = u / 0.8
    hop = 4 * a * (1 - a) * motion.height
  } else {
    const b = (u - 0.8) / 0.2
    hop = 4 * b * (1 - b) * motion.height * 0.12
  }

  // 앞뒤 뒤집기: phase가 0.5, 1.5, 2.5 … 를 지날 때마다 보이는 면이 바뀐다.
  // 끝에서 phase = flips(정수)가 되므로 마지막 면은 항상 finalFlat 면이다.
  const phase = motion.flips * e
  const turnsLeft = motion.flips - Math.round(phase)
  const flat = turnsLeft % 2 === 0 ? finalFlat : !finalFlat

  return {
    x: (motion.startX + from.x) * (1 - e) + landX * e,
    y: (motion.startY + from.y) * (1 - e) - hop,
    rotate: motion.spin * (1 - e),
    scaleX: Math.max(0.08, Math.abs(Math.cos(Math.PI * phase))),
    flat,
  }
}

// 오뚜기처럼 흔들리다 넘어가는 모습 (w: 0~1)
// tilt: 가락이 긴 축을 중심으로 옆으로 기운 각도. 0이면 배가 정면, π(180도)면 등이 정면.
function wobblePose({ dir, sway, landX }, w) {
  let tilt
  let slide = 0 // 넘어가면서 옆으로 굴러간 정도 (0 → 1)
  if (w < 0.55) {
    // 1) 좌우로 한 번 반 흔들린다 (점점 크게)
    const a = w / 0.55
    tilt = dir * sway * (0.6 + 0.4 * a) * Math.sin(3 * Math.PI * a)
  } else if (w < 0.8) {
    // 2) 넘어갈 쪽으로 기울어서 거의 옆으로 선 채 아슬아슬하게 버틴다
    const a = (w - 0.55) / 0.25
    const lean = 0.42 * Math.PI * easeOut(Math.min(1, a * 1.6))
    tilt = dir * (lean + 0.03 * Math.sin(4 * Math.PI * a))
    slide = 0.3 * a
  } else {
    // 3) 결국 넘어가서 등이 보이며 멈춘다
    const a = (w - 0.8) / 0.2
    tilt = dir * (0.42 * Math.PI + 0.58 * Math.PI * easeIn(a))
    slide = 0.3 + 0.7 * a
  }
  const side = Math.sin(tilt)
  return {
    x: landX * (1 - slide) + 7 * side, // 기운 쪽으로 몸통이 조금 굴러간다
    y: -3 * Math.abs(side) * (w < 0.55 ? 0 : 1) * (1 - Math.max(0, (w - 0.8) / 0.2)),
    rotate: 0,
    scaleX: Math.max(0.08, Math.abs(Math.cos(tilt))),
    flat: Math.abs(tilt) < Math.PI / 2,
  }
}
