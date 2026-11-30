// 윷판과 말을 그리는 화면 부품 (SVG 그림)
// 규칙 판단은 하지 않는다. 어떤 말을 누를 수 있고 어디로 갈 수 있는지는 GameScreen이 알려 준다.
import { POINTS, EXIT_POINT } from './boardLayout.js'
import { getGroupAt } from '../rules/game.js'
import { AURA_COLORS } from './aura.js'
import { boardPixels, pieceSprite, MARKS, BOARD_UNIT, BOARD_ORIGIN } from './pixelArt.js'

const PIECE_PX = 6 // 말 픽셀 한 칸 = 6 (13칸 = 78, 휴대폰 화면에서 약 37px)
const RING_R = 46 // 도착 칸의 동그라미 크기
const AURA_R = 68 // 아우라 크기 (말보다 넓게 번진다)

// 윷판 그림 (나무 테두리, 한지, 선, 칸). 늘 같으므로 한 번만 만들어 두고 계속 쓴다
const BOARD_LAYER = (
  <g className="pixel" transform={`translate(${BOARD_ORIGIN} ${BOARD_ORIGIN}) scale(${BOARD_UNIT})`}>
    {boardPixels().map((p, n) => (
      <rect key={n} x={p.x} y={p.y} width={p.w} height={p.h} className={p.c} />
    ))}
  </g>
)

// 키보드(Enter, 스페이스)로도 누를 수 있게 해 주는 도우미
const onEnter = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn()
  }
}

// props
// - state: 게임 상태
// - clickablePieceIds: 지금 누를 수 있는 말(묶음 대표) id 목록
// - selectedPieceId: 지금 고른 말 id (없으면 null)
// - targets: 고른 말이 갈 수 있는 곳 [{ key, to, finishes, stacks, resultLabel, label }]  (resultLabel: 그 자리로 갈 때 쓰는 결과 이름)
//   finishes(완주)는 판 밖의 완주 자리(FinishSpot.jsx)에 그리므로 여기서는 그리지 않는다
// - moving: 한 칸씩 움직이는 중인 말 { owner, count(업힌 개수), at(지금 칸 또는 'exit') } (없으면 null)
// - hitRadius: 손가락으로 누르기 쉽게 만든 투명한 누르는 영역의 반지름 (윷판 좌표 단위)
// - onPieceClick(pieceId), onTargetClick(key)
export default function Board({ state, clickablePieceIds = [], selectedPieceId = null, targets = [], moving = null, hitRadius = RING_R, onPieceClick, onTargetClick }) {
  const waitingHere = getGroupAt(state, 0).some((p) => p.status === 'waiting')

  return (
    // role="group": 화면 읽기 프로그램이 윷판을 "그림 한 장"이 아니라 "누를 수 있는 것들이 든 묶음"으로 읽게 한다.
    // (role="img"이면 안쪽의 말, 갈 곳 버튼을 읽지 못한다)
    <svg className="board" viewBox="-50 -50 700 700" role="group" aria-label="윷판">
      {/* 판: 나무 테두리, 한지 바탕, 선, 칸 (픽셀 그림, pixelArt.js) */}
      {BOARD_LAYER}

      {/* 아우라: 고를 수 있는 말은 은은하게 깜빡이고, 고른 말은 켜진 채로 있다. 다른 말을 가리지 않게 말보다 먼저 그린다 */}
      <defs>
        {AURA_COLORS.map((color, owner) => (
          <radialGradient key={owner} id={`aura-${owner}`}>
            <stop offset="0.62" stopColor={color} stopOpacity="1" />
            <stop offset="0.78" stopColor={color} stopOpacity="0.45" />
            <stop offset="0.98" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {Object.keys(POINTS).map((key) => {
        const leader = getGroupAt(state, Number(key))[0]
        if (!leader) return null
        const selected = selectedPieceId === leader.id
        if (!selected && !clickablePieceIds.includes(leader.id)) return null
        const p = POINTS[key]
        return <circle key={`aura-${key}`} className={selected ? 'aura on' : 'aura'} cx={p.x} cy={p.y} r={AURA_R} fill={`url(#aura-${leader.owner})`} />
      })}

      {/* 말 (같은 칸의 내 말들은 하나로 그리고 개수를 적는다) */}
      {Object.keys(POINTS).map((key) => {
        const pos = Number(key)
        const group = getGroupAt(state, pos)
        if (group.length === 0) return null
        const leader = group[0]
        const owner = state.players[leader.owner]
        const clickable = clickablePieceIds.includes(leader.id)
        const p = POINTS[pos]
        // 픽셀 그림 말: 플레이어 색과 플레이어마다 다른 가운데 무늬
        const sprite = pieceSprite(owner.color, MARKS[leader.owner])
        const half = (sprite.size * PIECE_PX) / 2
        return (
          <g
            key={`piece-${pos}`}
            className={`piece${clickable ? ' clickable' : ''}`}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            aria-label={`${owner.name}의 말 ${group.length}개, ${pos === 0 ? '출발점' : `${pos}번 칸`}${clickable ? ', 누르면 고르기' : ''}`}
            onClick={() => clickable && onPieceClick?.(leader.id)}
            onKeyDown={clickable ? onEnter(() => onPieceClick?.(leader.id)) : undefined}
          >
            <g className="pixel" transform={`translate(${p.x - half} ${p.y - half}) scale(${PIECE_PX})`}>
              {sprite.pixels.map((px, n) => (
                <rect key={n} x={px.x} y={px.y} width={px.w} height={px.h} className={px.c} fill={px.fill} />
              ))}
            </g>
            {/* 업은 말 개수: 말 오른쪽 위의 작은 배지 */}
            {group.length > 1 && (
              <g className="piece-count">
                <rect x={p.x + 16} y={p.y - 50} width="38" height="38" />
                <text x={p.x + 35} y={p.y - 20}>{group.length}</text>
              </g>
            )}
            {clickable && <circle cx={p.x} cy={p.y} r={hitRadius} className="hit" />}
          </g>
        )
      })}

      {/* 완주 대기 표시 (출발점 왼쪽 위, 판 안쪽. 말에 가려지지 않게 말 다음에 그린다) */}
      {waitingHere && (
        <text x={640} y={545} textAnchor="end" className="waiting-label">완주 대기 중</text>
      )}

      {/* 움직이는 중인 말: 자리가 바뀌면 다음 칸으로 미끄러진다 (App.css) */}
      {moving && <MovingPiece moving={moving} color={state.players[moving.owner].color} />}

      {/* 갈 수 있는 곳 (말 위에 그려서, 상대 말을 잡는 자리도 보이게 한다) */}
      {targets.filter((t) => !t.finishes).map((t) => {
        const p = POINTS[t.to]
        return (
          <g
            key={t.key}
            className="target"
            role="button"
            tabIndex={0}
            aria-label={t.label}
            onClick={() => onTargetClick?.(t.key)}
            onKeyDown={onEnter(() => onTargetClick?.(t.key))}
          >
            <circle cx={p.x} cy={p.y} r={RING_R} className="target-ring" />
            {/* 쓸 결과 이름 (예: "걸") */}
            {t.resultLabel && <text x={p.x} y={p.y + 13} className="target-text">{t.resultLabel}</text>}
            {t.stacks && <text x={p.x} y={p.y < 60 ? p.y + 74 : p.y - 52} className="target-text stack-text">업기</text>}
            <circle cx={p.x} cy={p.y} r={hitRadius} className="hit" />
          </g>
        )
      })}
    </svg>
  )
}

// 한 칸씩 움직이는 말
function MovingPiece({ moving, color }) {
  const p = moving.at === 'exit' ? EXIT_POINT : POINTS[moving.at]
  const sprite = pieceSprite(color, MARKS[moving.owner])
  const half = (sprite.size * PIECE_PX) / 2
  return (
    <g className="moving-piece" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
      <g className="pixel" transform={`translate(${-half} ${-half}) scale(${PIECE_PX})`}>
        {sprite.pixels.map((px, n) => (
          <rect key={n} x={px.x} y={px.y} width={px.w} height={px.h} className={px.c} fill={px.fill} />
        ))}
      </g>
      {moving.count > 1 && (
        <g className="piece-count">
          <rect x="16" y="-50" width="38" height="38" />
          <text x="35" y="-20">{moving.count}</text>
        </g>
      )}
    </g>
  )
}
