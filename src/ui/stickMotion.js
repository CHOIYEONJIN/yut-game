// 윷가락이 던져져서 굴러가는 움직임 계산 (그림은 YutSticks.jsx가 그린다)
//
// 화면은 멍석을 위에서 내려다본 모습이라서, 입체적인 움직임을 이렇게 흉내 낸다.
// - 옆으로 구르기(긴 축으로 돌기): 가로 폭이 줄었다 늘었다 하며 배/등이 번갈아 보인다
// - 재주넘기(앞뒤로 공중제비): 세로 길이가 줄었다 늘었다 하며 배/등이 번갈아 보인다
// - 평면 회전: 바닥과 나란히 빙글 돈다
// - 높이: 높이 뜰수록 커 보이고(lift), 그림자와 멀어진다
//
// 가락마다 움직임 성격(style)을 무작위로 고른다.
// - roll(구르기): 공중에서 데굴데굴 구르고, 떨어진 뒤에도 옆으로 조금 더 구른다
// - tumble(재주넘기): 높이 떠서 앞뒤로 공중제비를 돈다
// - slide(미끄러지기): 낮게 날아가 바닥에서 빙글 돌며 미끄러진다
// 시간 t(0 → 1)마다 모습을 계산하고, t = 1에는 반드시 서버가 정한 결과 면으로 제자리에 멈춘다.
//
// 오뚜기 장면(wobble): 가락이 둥근 등으로 떨어져서(그래서 배가 보이는 채로) 착지하자마자
// 오뚜기처럼 좌우로 계속 흔들리다가, 마지막에 넘어갈까 말까 버틴다.
// 결과가 등이면 결국 넘어가서 등이 보이고, 결과가 배면 넘어가지 않고 돌아와서 배로 멈춘다.

export const STYLES = ['roll', 'tumble', 'slide']

// 가락 하나의 움직임 정하기 (random: 0~1 사이 숫자를 주는 함수)
// wobble: 오뚜기 장면을 넣을지, flight: 그때 전체 시간 중 날아가서 착지하기까지의 비율
export function makeThrow(random = Math.random, { wobble = false, flight = 0.35 } = {}) {
  const pick = (min, max) => min + random() * (max - min)
  const int = (min, max) => min + Math.floor(random() * (max - min + 1))
  const sign = () => (random() < 0.5 ? -1 : 1)

  const r = random()
  const style = r < 0.45 ? 'roll' : r < 0.75 ? 'tumble' : 'slide'
  const motion = {
    style,
    delay: pick(0, 0.08), // 손에서 떠나는 때가 가락마다 조금씩 다르다 (전체 시간에 대한 비율)
    jx: pick(-6, 6), // 손 안에서 가락끼리 살짝 어긋난 정도 (px)
    jy: pick(-6, 6),
    tilt0: pick(-12, 12), // 손 안에서 살짝 비뚤어진 각도 (도). 처음엔 가락들이 거의 나란하다
    wobble: null,
  }

  if (style === 'roll') {
    const nGround = int(1, 2) // 떨어진 뒤 더 구르는 반 바퀴 수
    Object.assign(motion, {
      air: 0.55, // 전체 중 공중에 있는 비율 (나머지는 바닥에서)
      height: pick(40, 60), // 얼마나 높이 뜨는지 (px)
      nAir: int(2, 4), // 공중에서 옆으로 구르는 반 바퀴 수
      nGround,
      mAir: 0, // 재주넘기 반 바퀴 수
      lx: sign() * nGround * pick(9, 12), // 떨어지는 자리: 바닥에서 구른 만큼 옆에 떨어진다
      ly: pick(-6, 6),
      turns: random() < 0.3 ? sign() : 0, // 평면에서 한 바퀴 도는지 (-1, 0, 1)
    })
  } else if (style === 'tumble') {
    Object.assign(motion, {
      air: 0.7,
      height: pick(55, 80),
      nAir: int(0, 1),
      nGround: 0,
      mAir: int(2, 3),
      lx: pick(-4, 4),
      ly: sign() * pick(6, 12),
      turns: random() < 0.5 ? sign() : 0,
    })
  } else {
    Object.assign(motion, {
      air: 0.45,
      height: pick(25, 40),
      nAir: int(1, 2),
      nGround: 0,
      mAir: 0,
      lx: sign() * pick(12, 22), // 바닥에서 미끄러지는 거리
      ly: pick(-10, 10),
      turns: sign() * (random() < 0.3 ? 2 : 1), // 미끄러지며 빙글빙글
    })
  }

  if (wobble) {
    motion.wobble = {
      flight,
      dir: sign(), // 마지막에 어느 쪽으로 넘어갈 듯하는지
      amp: pick(0.85, 1.1), // 흔들리는 크기 (1이면 약 55도까지 기운다)
    }
  }
  return motion
}

// 한 번 던질 때 네 가락의 계획: [{ motion, span }]
// - span: 전체 시간 중 이 가락이 움직이는 비율 (이 시간이 지나면 멈춘다). 가장 늦은 가락은 1
// 가락마다 떨어지는 때와 멈추는 때를 다르게 해서, 네 개가 동시에 "툭" 떨어지지 않게 한다.
// 오뚜기 가락(wobbleIndex)은 가장 먼저 떨어져 흔들리다가, 마지막 가락이 멈출 즈음(전체 시간 끝) 결정된다.
export const WOBBLE_LAND = 0.2 // 오뚜기 가락이 떨어지는 때 (전체 시간에 대한 비율)

export function planThrow(count, wobbleIndex = null, random = Math.random) {
  const others = Array.from({ length: count }, (_, i) => i).filter((i) => i !== wobbleIndex)
  // 떨어지는 순서를 무작위로 섞는다
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[others[i], others[j]] = [others[j], others[i]]
  }
  const plan = new Array(count)
  const k = others.length
  const shift = wobbleIndex === null ? 0 : 0.08 // 오뚜기 가락이 먼저 떨어질 자리를 비워 둔다
  others.forEach((i, rank) => {
    const motion = makeThrow(random)
    // rank번째로 떨어지고, rank번째로 멈춘다 (마지막 가락은 전체 시간이 끝날 때 멈춤)
    const span = k === 1 ? 1 : rank === k - 1 ? 1 : 0.6 + (0.4 * rank) / (k - 1) + (random() - 0.5) * 0.04
    const land = 0.3 + shift + 0.13 * rank + (random() - 0.5) * 0.03 // 떨어지는 때 (전체 시간에 대한 비율)
    // 정한 때에 떨어지도록 공중에 있는 비율(air)을 맞춘다
    motion.air = Math.min(0.9, Math.max(0.3, (land / span - motion.delay) / (1 - motion.delay)))
    plan[i] = { motion, span }
  })
  if (wobbleIndex !== null) plan[wobbleIndex] = { motion: makeThrow(random, { wobble: true, flight: WOBBLE_LAND }), span: 1 }
  return plan
}

// 계획한 가락이 처음 바닥에 닿는 때 (전체 시간에 대한 비율)
export function landingTime({ motion, span }) {
  if (motion.wobble) return span * motion.wobble.flight
  return span * (motion.delay + motion.air * (1 - motion.delay))
}

// 속도 곡선: easeOut = 처음엔 빠르고 끝에서 천천히 / easeIn = 처음엔 천천히, 끝에서 빠르게
const easeOut = (x) => 1 - (1 - x) ** 3
const easeIn = (x) => x ** 3
const lerp = (a, b, k) => a + (b - a) * k
const clamp01 = (x) => Math.min(1, Math.max(0, x))

// t(0~1) 시점의 모습
// { x, y, rotate, angle, pitch, lift, flat, shadowX, shadowY }
// - x, y, rotate: 멈출 자리에서 얼마나 떨어져 있는지 / 얼마나 더 돌아가 있는지
// - angle: 긴 축으로 구른 각도. 0이면 배가 정면, π면 등이 정면 (그림은 stickSprite.js)
// - pitch: 재주넘은 각도. 0이면 누워 있음, π/2면 세워져서 짧아 보인다
// - lift: 높이 떠서 커 보이는 비율 (바닥이면 1)
// - flat: 지금 배(평평한 면)가 보이는지
// - shadowX, shadowY: 그림자가 멈출 자리에서 얼마나 떨어져 있는지
// from: 던지기 시작하는 곳(손 안의 묶음)이 멈출 자리에서 얼마나 떨어져 있는지
export function stickPose(motion, t, finalFlat, from = { x: 0, y: 0 }) {
  const w = motion.wobble
  if (w) {
    // 넘어갈 때는 옆으로 굴러가므로, 그만큼 반대쪽에 떨어진다 (px)
    const landX = finalFlat ? 0 : -w.dir * 8
    if (t < w.flight) {
      // 날아가서 둥근 등으로 떨어진다 (배가 보이는 채로). 바닥에서 더 구르지 않고 바로 흔들리기 시작한다
      const flight = { ...motion, air: 1, nGround: 0, lx: 0, ly: 0 }
      return flyPose(flight, t / w.flight, true, from, landX)
    }
    return wobblePose(w, (t - w.flight) / (1 - w.flight), finalFlat, landX)
  }
  return flyPose(motion, t, finalFlat, from, 0)
}

// 날아가서 떨어지는 모습. restX: 멈출 자리 대신 옆으로 이만큼 떨어진 곳에서 멈춘다
function flyPose(m, t, finalFlat, from, restX) {
  const u = clamp01((t - m.delay) / (1 - m.delay))
  const startX = from.x + m.jx
  const startY = from.y + m.jy
  const landX = m.lx + restX
  const landY = m.ly

  let gx, gy, h, roll, flip
  if (u < m.air) {
    // 공중: 손에서 떨어질 자리까지 날아가며 포물선으로 떴다 내려온다
    const a = u / m.air
    const k = easeOut(a) // 손을 떠나자마자 좌우로 빠르게 펼쳐진다
    gx = lerp(startX, landX, k)
    gy = lerp(startY, landY, k)
    h = 4 * a * (1 - a) * m.height
    roll = m.nAir * a // 옆으로 구른 반 바퀴 수
    flip = m.mAir * a // 재주넘은 반 바퀴 수
  } else {
    // 바닥: 한 번 작게 통 튀고, 구르거나 미끄러지며 멈출 자리로 간다
    const g = (u - m.air) / (1 - m.air)
    const e = easeOut(g)
    gx = lerp(landX, restX, e)
    gy = lerp(landY, 0, e)
    const b = g / 0.35
    h = g < 0.35 ? 4 * b * (1 - b) * m.height * 0.12 : 0
    roll = m.nAir + m.nGround * e
    flip = m.mAir
  }

  // 구른 각도. 끝에서 결과 면(배면 0, 등이면 π)이 되도록 맞춘다.
  // 재주넘기로 뒤집히면(반 바퀴마다) 위아래가 바뀌므로 π를 더한다. 바뀌는 순간은 가락이 세워져서 거의 안 보인다.
  const total = m.nAir + m.nGround + m.mAir
  const angle = Math.PI * (roll + Math.round(flip) - total) + (finalFlat ? 0 : Math.PI)

  return {
    x: gx,
    y: gy - h,
    // 평면 회전: 손 안의 각도(tilt0)에서 출발해 turns 바퀴 돌고 0도로 멈춘다
    rotate: (m.tilt0 - m.turns * 360) * (1 - easeOut(u)),
    angle,
    pitch: Math.PI * flip,
    lift: 1 + h / 160,
    flat: Math.cos(angle) > 0,
    // 그림자는 바닥에 있고, 높이 뜰수록 오른쪽 아래로 조금 비켜난다 (빛이 왼쪽 위에서 온다)
    shadowX: gx + h * 0.15,
    shadowY: gy + h * 0.1,
  }
}

// 오뚜기처럼 흔들리는 모습 (s: 착지 후 0 → 1)
// tilt: 가락이 긴 축을 중심으로 옆으로 기운 각도. 0이면 배가 정면, ±π/2면 옆으로 섬, π면 등이 정면.
// 1) 착지 충격으로 바로 크게 기울고, 좌우로 몇 번 흔들린다
// 2) 마지막 흔들림에서 거의 옆으로 선 채(약 81도) 넘어갈까 말까 파르르 버틴다
// 3) 결과가 등이면 넘어가고, 배면 반대쪽으로 돌아와 몇 번 잦아들며 멈춘다
const ROCK = [
  [0, 0],
  [0.12, 0.95],
  [0.27, -0.75],
  [0.42, 1.1],
  [0.56, -0.7],
  [0.72, 1.42],
]
const BRINK = 1.42 // 버티는 각도 (라디안). 옆으로 서는 각도(약 1.57)보다 조금 덜 기울었다
const HOLD_END = 0.84 // 버티기가 끝나는 때
const FALL_BACK = [
  [HOLD_END, BRINK],
  [0.93, -0.35],
  [0.975, 0.12],
  [1, 0],
]

// 점들 사이를 부드럽게 잇는다 (끝점에서 잠깐 멈췄다가 방향을 바꾸는 흔들림)
function swing(keys, s, firstFast = false) {
  for (let n = 1; n < keys.length; n++) {
    const [s0, v0] = keys[n - 1]
    const [s1, v1] = keys[n]
    if (s <= s1) {
      const k = (s - s0) / (s1 - s0)
      // 첫 구간은 착지 충격으로 빠르게 기울기 시작한다
      const e = n === 1 && firstFast ? Math.sin((Math.PI / 2) * k) : (1 - Math.cos(Math.PI * k)) / 2
      return v0 + (v1 - v0) * e
    }
  }
  return keys[keys.length - 1][1]
}

function wobblePose({ dir, amp }, s, finalFlat, landX) {
  let tilt
  let slide = 0 // 넘어가면서 옆으로 굴러간 정도 (0 → 1)
  if (s < ROCK[ROCK.length - 1][0]) {
    // 마지막 버티기 직전까지: 흔들림 크기는 amp를 곱하되, 마지막 꼭짓점(BRINK)은 그대로
    const keys = ROCK.map(([k, v], n) => [k, n === ROCK.length - 1 ? v : v * amp])
    tilt = swing(keys, s, true)
  } else if (s < HOLD_END) {
    // 넘어갈까 말까 파르르 떨며 버틴다
    const a = (s - 0.72) / (HOLD_END - 0.72)
    tilt = BRINK + 0.06 * Math.sin(4 * Math.PI * a)
  } else if (!finalFlat) {
    // 결과가 등: 결국 넘어가서 등이 보인다 (처음엔 천천히, 점점 빠르게)
    const a = (s - HOLD_END) / (1 - HOLD_END)
    tilt = BRINK + (Math.PI - BRINK) * easeIn(a)
    slide = a
  } else {
    // 결과가 배: 넘어가지 않고 돌아와서 잦아든다
    tilt = swing(FALL_BACK, s)
  }
  tilt *= dir
  const side = Math.sin(tilt)
  const x = landX * (1 - slide) + 7 * side // 기운 쪽으로 몸통이 조금 굴러간다
  return {
    x,
    y: -3 * Math.abs(side), // 옆으로 설수록 살짝 들린다
    rotate: 0,
    angle: tilt,
    pitch: 0,
    lift: 1,
    flat: Math.abs(tilt) < Math.PI / 2,
    shadowX: x,
    shadowY: 0,
  }
}
