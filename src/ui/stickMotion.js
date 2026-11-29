// 윷가락이 던져져서 굴러가는 움직임 계산 (그림은 YutSticks.jsx가 그린다)
// 가락마다 날아가는 방향, 높이, 도는 양, 뒤집히는 횟수를 무작위로 정하고,
// 시간(t: 0 → 1)에 따라 지금 어디에 어떤 모습으로 있는지를 계산한다.
// 마지막(t = 1)에는 반드시 서버가 정한 결과 모습으로 멈춘다.

// 가락 하나의 움직임 정하기 (random: 0~1 사이 숫자를 주는 함수)
export function makeThrow(random = Math.random) {
  const pick = (min, max) => min + random() * (max - min)
  const sign = () => (random() < 0.5 ? -1 : 1)
  return {
    delay: pick(0, 0.12), // 손에서 떠나는 때가 가락마다 조금씩 다르다 (전체 시간에 대한 비율)
    startX: sign() * pick(25, 60), // 시작할 때 좌우로 얼마나 떨어져 있는지 (px)
    startY: pick(-15, 25), // 시작할 때 위아래로 얼마나 떨어져 있는지 (px)
    height: pick(45, 75), // 얼마나 높이 튀어 오르는지 (px)
    spin: sign() * pick(300, 680), // 공중에서 빙글빙글 도는 양 (도)
    flips: 3 + Math.floor(random() * 4), // 공중에서 앞뒤로 뒤집히는 횟수 (3~6번)
  }
}

// 처음엔 빠르고 끝에서 천천히 멈추는 속도
const easeOut = (x) => 1 - (1 - x) ** 3

// t(0~1) 시점의 모습: { x, y, rotate, scaleX, flat }
// from: 시작 위치를 더 옮기고 싶을 때 (낙: 멍석 안에서 출발해 바깥으로 날아가도록)
// - x, y, rotate: 멈출 자리에서 얼마나 떨어져 있는지 / 얼마나 더 돌아가 있는지
// - scaleX: 가로로 얼마나 납작한지 (0에 가까우면 옆면이 보이며 뒤집히는 중)
// - flat: 지금 배(평평한 면)가 보이는지
export function stickPose(motion, t, finalFlat, from = { x: 0, y: 0 }) {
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
  // 끝에서 phase = flips(정수)가 되므로 마지막 면은 항상 결과 면이다.
  const phase = motion.flips * e
  const turnsLeft = motion.flips - Math.round(phase)
  const flat = turnsLeft % 2 === 0 ? finalFlat : !finalFlat

  return {
    x: (motion.startX + from.x) * (1 - e),
    y: (motion.startY + from.y) * (1 - e) - hop,
    rotate: motion.spin * (1 - e),
    scaleX: Math.max(0.08, Math.abs(Math.cos(Math.PI * phase))),
    flat,
  }
}
