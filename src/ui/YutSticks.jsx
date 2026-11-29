// 윷가락 4개를 멍석 위에 그리는 화면 부품
// - sticks: { faces: [배인지 x4], out: [판 밖인지 x4] } (아직 안 던졌으면 null)
// - rolling: 지금 굴러가는 중인지 (true면 굴러가는 움직임을 보여 주고 결과 글자는 숨긴다)
// - rollKey: 던질 때마다 바뀌는 숫자 (움직임을 처음부터 다시 시작하기 위해 사용)
// - resultLabel: 결과 글자 (예: '개', '낙')

const STICK_W = 30
const STICK_H = 120
const GAP = 22
const MAT = { x: 20, y: 16, w: 300, h: 150 } // 멍석(윷을 던지는 판) 위치와 크기

export default function YutSticks({ sticks, rolling, rollKey, resultLabel }) {
  const faces = sticks?.faces ?? [false, false, false, false]
  const out = sticks?.out ?? [false, false, false, false]
  const totalW = STICK_W * 4 + GAP * 3
  const startX = MAT.x + (MAT.w - totalW) / 2

  return (
    <div className="yut-area">
      <svg className="yut-svg" viewBox="0 0 400 190" role="img" aria-label={rolling ? '윷을 던지는 중' : `윷 결과 ${resultLabel ?? '없음'}`}>
        {/* 멍석: 짚으로 엮은 판. 가로줄로 엮은 느낌을 낸다 */}
        <rect x={MAT.x} y={MAT.y} width={MAT.w} height={MAT.h} rx="10" className="mat" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={MAT.x + 8} x2={MAT.x + MAT.w - 8} y1={MAT.y + 15 * (i + 1)} y2={MAT.y + 15 * (i + 1)} className="mat-weave" />
        ))}

        {faces.map((flat, i) => {
          // 판 밖으로 나간 가락은 멍석 오른쪽 바깥에 비스듬히 놓는다
          const x = out[i] ? MAT.x + MAT.w + 22 : startX + i * (STICK_W + GAP)
          const y = out[i] ? MAT.y + 40 : MAT.y + (MAT.h - STICK_H) / 2
          const tilt = out[i] ? 28 : (i - 1.5) * 4 // 살짝 삐뚤게 놓아 손으로 던진 느낌
          return (
            <g key={`${rollKey}-${i}`} transform={`translate(${x} ${y}) rotate(${tilt} ${STICK_W / 2} ${STICK_H / 2})`}>
              <g
                className={`stick${rolling ? ' rolling' : ''}${sticks ? '' : ' idle'}`}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                {flat ? <FlatSide marked={i === 0} /> : <RoundSide />}
              </g>
            </g>
          )
        })}
      </svg>
      {/* key가 바뀌면 글자가 새로 그려져서 "툭" 나타나는 움직임이 다시 나온다 */}
      <p key={`${rollKey}-${rolling}`} className="yut-result" aria-live="polite">
        {rolling ? ' ' : resultLabel ?? ' '}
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

// 배(평평한 면): 밝은 나무색과 ✕ 무늬 세 개 (무늬가 잘 보이도록 나뭇결은 넣지 않는다)
// marked가 true면 빽도 가락이라서 아래쪽에 빨간 표시를 하나 더 그린다
function FlatSide({ marked }) {
  return (
    <>
      <StickBody face="px-flat" />
      <Px x={1} y={5} h={34} c="px-flat-light" />
      <Px x={8} y={5} h={34} c="px-flat-dark" />
      <Cross top={7} />
      <Cross top={17} />
      <Cross top={27} />
      {marked && <Px x={4} y={34} w={2} h={2} c="px-backdo" />}
    </>
  )
}

// 등(둥근 면): 짙은 나무색, 나뭇결 세 줄과 가운데 반짝이는 줄로 볼록한 느낌을 낸다
function RoundSide() {
  return (
    <>
      <StickBody face="px-round" />
      <Px x={1} y={5} h={34} c="px-round-light" />
      <Px x={8} y={5} h={34} c="px-round-dark" />
      <Px x={2} y={7} h={29} c="px-round-grain" />
      <Px x={4} y={5} h={33} c="px-round-shine" />
      <Px x={6} y={8} h={28} c="px-round-grain" />
      <Px x={7} y={6} h={31} c="px-round-grain" />
    </>
  )
}
