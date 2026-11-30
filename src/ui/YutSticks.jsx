// 윷가락 4개를 둥근 나무판 위에 그리는 화면 부품
// - sticks: { faces: [배인지 x4], out: [판 밖인지 x4] } (아직 안 던졌으면 null)
// - rolling: 지금 굴러가는 중인지 (true면 굴러가는 움직임을 보여 주고 결과 글자는 숨긴다)
// - rollKey: 던질 때마다 바뀌는 숫자 (움직임을 처음부터 다시 시작하기 위해 사용)
// - resultLabel: 결과 글자 (예: '개', '낙')
// - rollMs: 가락들이 날아가서 멈추기까지의 시간 (밀리초)
// - wobbleIndex: 오뚜기처럼 흔들리다 넘어가는 장면을 보여 줄 가락 번호 (없으면 null)
// - wobbleMs: 오뚜기 장면이 있을 때 전체 시간을 이만큼 늘린다.
//   네 가락은 서로 다른 때에 떨어지고, 오뚜기 가락은 가장 먼저 떨어져 흔들리다가 마지막 가락이 멈출 즈음 결정된다
//
// - size: 나무판 크기(px). 없으면 있는 자리의 너비에 맞춘다 (연습 화면)
// 던지면 네 가락이 가운데 한 묶음에서 출발해 좌우로 펼쳐지듯 날아가고,
// 가락마다 구르기 / 재주넘기 / 미끄러지기를 하다가 서버가 정한 결과 면으로 멈춘다 (움직임 계산은 stickMotion.js)
import { useEffect, useRef, useState } from 'react'
import { sound, knockTimes } from './sound.js'
import { planThrow, stickPose, landingTime } from './stickMotion.js'
import { stickPixels } from './stickSprite.js'
import { woodPlatePixels } from './matPixels.js'

const STICK_W = 30
const STICK_H = 120
const GAP = 8
const MAT = { x: 0, y: 0, w: 200, h: 200 } // 나무판 위치와 크기
const OUT = { x: 184, y: 60, tilt: 10 } // 낙: 판 밖으로 나간 가락이 놓이는 곳 (화면 밖으로 잘리지 않을 만큼만)
// 던지기 시작하는 곳: 나무판 가운데 아래쪽 (손에 한 묶음으로 쥐고 있던 자리)
// 네 가락은 이 자리에서 7px씩 나란히 겹쳐 쥐어져 있다
const HAND = { x: MAT.x + MAT.w / 2 - STICK_W / 2, y: MAT.y + (MAT.h - STICK_H) / 2 + 30 }
const REST = { x: 0, y: 0, rotate: 0, pitch: 0, lift: 1, shadowX: 0, shadowY: 0 }
const PX = 3 // 픽셀 한 칸 = 3px (가락 10칸 × 40칸 = 30 × 120)
// 나무판 픽셀 그림 (한 번만 만들어 두고 계속 쓴다). 66칸 × 3px = 198px
const MAT_PIXELS = woodPlatePixels(66)

export default function YutSticks({ sticks, rolling, rollKey, resultLabel, rollMs = 1400, wobbleIndex = null, wobbleMs = 0, size }) {
  const faces = sticks?.faces ?? [false, false, false, false]
  const out = sticks?.out ?? [false, false, false, false]
  const totalW = STICK_W * 4 + GAP * 3
  const startX = MAT.x + (MAT.w - totalW) / 2
  const totalMs = rollMs + (wobbleIndex === null ? 0 : wobbleMs)

  // 던진 뒤 지난 시간 (밀리초). 던질 때마다 가락별 움직임을 새로 정하고,
  // 화면이 다시 그려질 때마다(requestAnimationFrame) 시간을 올린다.
  const [elapsed, setElapsed] = useState(Infinity)
  const motionsRef = useRef([])
  useEffect(() => {
    if (!rolling) return
    // 가락마다 떨어지는 때와 멈추는 때를 정한다 (stickMotion.js의 planThrow)
    motionsRef.current = planThrow(faces.length, wobbleIndex)
    // 가락이 바닥에 닿을 때마다 나무 부딪히는 소리
    const knocks = knockTimes(motionsRef.current, totalMs, landingTime).map((ms) => setTimeout(() => sound.knock(), ms))
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const ms = now - start
      setElapsed(ms)
      if (ms < totalMs) frame = requestAnimationFrame(tick)
    })
    return () => {
      cancelAnimationFrame(frame)
      knocks.forEach(clearTimeout)
    }
    // 던질 때(rollKey가 바뀔 때)만 새로 시작한다 (faces는 일부러 넣지 않음)
  }, [rolling, rollKey, rollMs, totalMs, wobbleIndex])

  // 가락마다 지금 모습 계산
  const cx = STICK_W / 2
  const cy = STICK_H / 2
  const items = faces.map((flat, i) => {
    // 나무판 위 자리. 판 밖으로 나간 가락은 나무판 오른쪽 바깥에 비스듬히 놓는다
    const x = out[i] ? OUT.x : startX + i * (STICK_W + GAP)
    const y = out[i] ? OUT.y : MAT.y + (MAT.h - STICK_H) / 2
    const tilt = out[i] ? OUT.tilt : (i - 1.5) * 4 // 살짝 삐뚤게 놓아 손으로 던진 느낌
    const plan = motionsRef.current[i]
    const motion = plan?.motion
    // 가락마다 자기 시간(span)에 맞춰 움직인다
    const t = plan ? Math.min(1, elapsed / (totalMs * plan.span)) : 1
    const pose =
      rolling && motion
        ? stickPose(motion, t, flat, { x: HAND.x + (i - 1.5) * 7 - x, y: HAND.y - y })
        : { ...REST, angle: flat ? 0 : Math.PI, flat }
    // 지금 각도에서 보이는 입체 픽셀 그림
    const sprite = stickPixels(pose.angle, pose.pitch, { marked: i === 0 })
    return { i, x, y, tilt, pose, sprite }
  })
  // 높이 뜬 가락이 다른 가락 위에 그려지도록 순서를 정한다
  const drawOrder = [...items].sort((a, b) => a.pose.lift - b.pose.lift)

  return (
    <div className="yut-area" style={size ? { width: size, height: size } : undefined}>
      <svg className="yut-svg" viewBox="0 0 200 200" role="img" aria-label={rolling ? '윷을 던지는 중' : `윷 결과 ${resultLabel ?? '없음'}`}>
        {/* 나무판 (픽셀 그림, matPixels.js) */}
        <g className="mat" transform={`translate(${MAT.x + 1} ${MAT.y + 1})`}>
          {MAT_PIXELS.map((p, n) => (
            <rect key={n} x={p.x * PX} y={p.y * PX} width={p.w * PX} height={p.h * PX} className={p.c} />
          ))}
        </g>

        {/* 그림자: 바닥에 붙어 있고, 가락이 높이 뜰수록 옅어진다. 크기는 지금 보이는 가락 모양을 따른다 */}
        {sticks &&
          items.map(({ i, x, y, tilt, pose, sprite }) => (
            <rect
              key={`shadow-${i}`}
              x={cx - (sprite.w * PX) / 2}
              y={cy - (sprite.h * PX) / 2}
              width={sprite.w * PX}
              height={sprite.h * PX}
              rx="8"
              className="stick-shadow"
              opacity={Math.max(0.08, 0.3 - (pose.lift - 1) * 0.6)}
              transform={`translate(${x + pose.shadowX + 3} ${y + pose.shadowY + 4}) rotate(${tilt + pose.rotate} ${cx} ${cy})`}
            />
          ))}

        {drawOrder.map(({ i, x, y, tilt, pose, sprite }) => (
          <g key={i} transform={`translate(${x + pose.x} ${y + pose.y}) rotate(${tilt + pose.rotate} ${cx} ${cy})`}>
            {/* 가락 가운데를 기준으로, 높이 뜬 만큼 크게(lift) 그린다 */}
            <g
              className={`stick${sticks ? '' : ' idle'}`}
              transform={`translate(${cx} ${cy}) scale(${pose.lift}) translate(${(-sprite.w * PX) / 2} ${(-sprite.h * PX) / 2})`}
            >
              {sprite.pixels.map((p, n) => (
                <rect key={n} x={p.x * PX} y={p.y * PX} width={p.w * PX} height={p.h * PX} className={p.c} />
              ))}
            </g>
          </g>
        ))}
      </svg>
      {/* key가 바뀌면 글자가 새로 그려져서 "툭" 나타나는 움직임이 다시 나온다 */}
      <p key={`${rollKey}-${rolling}`} className="yut-result" aria-live="polite">
        {rolling ? ' ' : resultLabel ?? ' '}
      </p>
    </div>
  )
}
