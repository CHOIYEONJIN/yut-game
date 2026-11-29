// 윷가락 4개를 멍석 위에 그리는 화면 부품
// - sticks: { faces: [배인지 x4], out: [판 밖인지 x4] } (아직 안 던졌으면 null)
// - rolling: 지금 굴러가는 중인지 (true면 굴러가는 움직임을 보여 주고 결과 글자는 숨긴다)
// - rollKey: 던질 때마다 바뀌는 숫자 (움직임을 처음부터 다시 시작하기 위해 사용)
// - resultLabel: 결과 글자 (예: '개', '낙')
// - rollMs: 가락들이 날아가서 멈추기까지의 시간 (밀리초)
// - wobbleIndex: 오뚜기처럼 흔들리다 넘어가는 장면을 보여 줄 가락 번호 (없으면 null)
// - wobbleMs: 오뚜기 장면에 더 쓰는 시간. 다른 가락들이 rollMs에 멈춘 뒤, 그 가락만 이만큼 더 흔들리다 넘어간다
//
// 던지면 네 가락이 가운데 한 묶음에서 출발해 좌우로 펼쳐지듯 날아가고,
// 가락마다 구르기 / 재주넘기 / 미끄러지기를 하다가 서버가 정한 결과 면으로 멈춘다 (움직임 계산은 stickMotion.js)
import { useEffect, useRef, useState } from 'react'
import { makeThrow, stickPose } from './stickMotion.js'

const STICK_W = 30
const STICK_H = 120
const GAP = 22
const MAT = { x: 20, y: 16, w: 300, h: 150 } // 멍석(윷을 던지는 판) 위치와 크기
// 던지기 시작하는 곳: 멍석 가운데 아래쪽 (손에 한 묶음으로 쥐고 있던 자리)
// 네 가락은 이 자리에서 7px씩 나란히 겹쳐 쥐어져 있다
const HAND = { x: MAT.x + MAT.w / 2 - STICK_W / 2, y: MAT.y + (MAT.h - STICK_H) / 2 + 30 }
const REST = { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1, lift: 1, shadowX: 0, shadowY: 0 }

export default function YutSticks({ sticks, rolling, rollKey, resultLabel, rollMs = 1400, wobbleIndex = null, wobbleMs = 0 }) {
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
    motionsRef.current = faces.map((_, i) =>
      makeThrow(Math.random, { wobble: i === wobbleIndex, flight: rollMs / totalMs }),
    )
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const ms = now - start
      setElapsed(ms)
      if (ms < totalMs) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
    // 던질 때(rollKey가 바뀔 때)만 새로 시작한다 (faces는 일부러 넣지 않음)
  }, [rolling, rollKey, rollMs, totalMs, wobbleIndex])

  // 가락마다 지금 모습 계산
  const cx = STICK_W / 2
  const cy = STICK_H / 2
  const items = faces.map((flat, i) => {
    // 멍석 위 자리. 판 밖으로 나간 가락은 멍석 오른쪽 바깥에 비스듬히 놓는다
    const x = out[i] ? MAT.x + MAT.w + 22 : startX + i * (STICK_W + GAP)
    const y = out[i] ? MAT.y + 40 : MAT.y + (MAT.h - STICK_H) / 2
    const tilt = out[i] ? 28 : (i - 1.5) * 4 // 살짝 삐뚤게 놓아 손으로 던진 느낌
    const motion = motionsRef.current[i]
    // 오뚜기 가락은 전체 시간에 맞춰, 나머지 가락은 rollMs에 맞춰 움직인다
    const t = Math.min(1, elapsed / (motion?.wobble ? totalMs : rollMs))
    const pose = rolling && motion ? stickPose(motion, t, flat, { x: HAND.x + (i - 1.5) * 7 - x, y: HAND.y - y }) : { ...REST, flat }
    return { i, x, y, tilt, pose }
  })
  // 높이 뜬 가락이 다른 가락 위에 그려지도록 순서를 정한다
  const drawOrder = [...items].sort((a, b) => a.pose.lift - b.pose.lift)

  return (
    <div className="yut-area">
      <svg className="yut-svg" viewBox="0 0 400 190" role="img" aria-label={rolling ? '윷을 던지는 중' : `윷 결과 ${resultLabel ?? '없음'}`}>
        {/* 멍석: 짚으로 엮은 판. 가로줄로 엮은 느낌을 낸다 */}
        <rect x={MAT.x} y={MAT.y} width={MAT.w} height={MAT.h} rx="10" className="mat" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={MAT.x + 8} x2={MAT.x + MAT.w - 8} y1={MAT.y + 15 * (i + 1)} y2={MAT.y + 15 * (i + 1)} className="mat-weave" />
        ))}

        {/* 그림자: 바닥에 붙어 있고, 가락이 높이 뜰수록 옅어진다 */}
        {sticks &&
          items.map(({ i, x, y, tilt, pose }) => (
            <rect
              key={`shadow-${i}`}
              width={STICK_W}
              height={STICK_H}
              rx="8"
              className="stick-shadow"
              opacity={Math.max(0.08, 0.3 - (pose.lift - 1) * 0.6)}
              transform={`translate(${x + pose.shadowX + 3} ${y + pose.shadowY + 4}) rotate(${tilt + pose.rotate} ${cx} ${cy}) translate(${cx} ${cy}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-cx} ${-cy})`}
            />
          ))}

        {drawOrder.map(({ i, x, y, tilt, pose }) => (
          <g key={i} transform={`translate(${x + pose.x} ${y + pose.y}) rotate(${tilt + pose.rotate} ${cx} ${cy})`}>
            {/* 가로/세로로 눌렀다 펴서 구르거나 재주넘는 것처럼, 크게 해서 높이 뜬 것처럼 보이게 한다 */}
            <g
              className={`stick${sticks ? '' : ' idle'}`}
              transform={`translate(${cx} ${cy}) scale(${pose.scaleX * pose.lift} ${pose.scaleY * pose.lift}) translate(${-cx} ${-cy})`}
            >
              {pose.flat ? <FlatSide marked={i === 0} /> : <RoundSide />}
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

// ---------- 윷가락 그림 (2D 픽셀 그림체) ----------
// 가락 하나를 가로 10칸 × 세로 40칸의 작은 네모(픽셀)로 그린다. 한 칸 = 3px → 30 × 120
const PX = STICK_W / 10

// 픽셀 네모 하나 (x, y, 너비, 높이는 칸 단위)
function Px({ x, y, w = 1, h = 1, c }) {
  return <rect x={x * PX} y={y * PX} width={w * PX} height={h * PX} className={c} />
}

// 두 면이 같이 쓰는 몸통: 진한 테두리(모서리는 한 칸씩 깎아 둥글게 보이게)와 윗부분 나무 단면
function StickBody({ face }) {
  return (
    <>
      <Px x={1} y={0} w={8} h={1} c="px-outline" />
      <Px x={0} y={1} w={10} h={38} c="px-outline" />
      <Px x={1} y={39} w={8} h={1} c="px-outline" />
      <Px x={1} y={1} w={8} h={38} c={face} />
      {/* 윗부분: 잘린 나무 단면 (밝은 색) + 그 아래 그림자 한 줄 */}
      <Px x={1} y={1} w={8} h={3} c="px-cap" />
      <Px x={1} y={4} w={8} h={1} c="px-outline-soft" />
    </>
  )
}

// ✕ 무늬 하나 (6 × 6칸). top: 무늬가 시작하는 줄
function Cross({ top }) {
  return [0, 1, 2, 3, 4, 5].map((d) => (
    <g key={d}>
      <Px x={2 + d} y={top + d} c="px-mark" />
      <Px x={7 - d} y={top + d} c="px-mark" />
    </g>
  ))
}

// 배(평평한 면): 밝은 나무색, 무늬 없이 깔끔하게
// marked가 true면 빽도 가락이라서 아래쪽에 빨간 표시를 하나 더 그린다
function FlatSide({ marked }) {
  return (
    <>
      <StickBody face="px-flat" />
      <Px x={1} y={5} h={34} c="px-flat-light" />
      <Px x={8} y={5} h={34} c="px-flat-dark" />
      {marked && <Px x={4} y={34} w={2} h={2} c="px-backdo" />}
    </>
  )
}

// 등(둥근 면): 짙은 나무색과 굵은 ✕ 무늬 세 개 (무늬가 잘 보이도록 나뭇결은 넣지 않는다)
function RoundSide() {
  return (
    <>
      <StickBody face="px-round" />
      <Px x={1} y={5} h={34} c="px-round-light" />
      <Px x={8} y={5} h={34} c="px-round-dark" />
      <Cross top={7} />
      <Cross top={17} />
      <Cross top={27} />
    </>
  )
}
