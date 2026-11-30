// 출발 대기: 윷판의 출발 칸 바깥(완주 자리 오른쪽)에, 지금 차례인 사람의 출발 전 말을 모아 보여 준다
// 어느 대기 말을 꺼내도 결과가 같으므로 상자 전체가 버튼 하나다 (손가락으로 누르기 쉽게)
// props: state, clickablePieceIds, selectedPieceId, onPieceClick(대표 말 id), size(상자 너비 px)
import { AURA_COLORS } from './aura.js'
import PieceIcon from './PieceIcon.jsx'
import { PIECES_PER_PLAYER } from '../rules/game.js'

export default function HomeDock({ state, clickablePieceIds = [], selectedPieceId = null, onPieceClick, size }) {
  const owner = state.current
  const player = state.players[owner]
  const home = state.pieces.filter((p) => p.owner === owner && p.status === 'home')
  const leader = home.find((p) => clickablePieceIds.includes(p.id))
  const selected = home.some((p) => p.id === selectedPieceId)
  // 아우라는 말 하나에만: 꺼낼 수 있으면 깜빡이고, 골랐으면 켜진 채로 있다
  const aura = selected ? 'dock-aura on' : leader ? 'dock-aura' : null
  const cell = Math.floor(size / 2) - 4
  return (
    <button
      type="button"
      className={`home-dock${leader ? ' clickable' : ''}`}
      disabled={!leader}
      aria-label={leader ? `${player.name}의 새 말 꺼내기` : `${player.name}의 출발 전 말 ${home.length}개`}
      onClick={() => leader && onPieceClick?.(leader.id)}
    >
      <span className="dock-label">출발 대기</span>
      <span className="dock-grid">
        {Array.from({ length: PIECES_PER_PLAYER }, (_, i) => (
          <span key={i} className={i < home.length ? 'dock-cell' : 'dock-cell empty'} style={{ width: cell, height: cell }}>
            {i === 0 && aura && <span className={aura} style={{ '--g': AURA_COLORS[owner] }} />}
            {i < home.length && <PieceIcon color={player.color} owner={owner} size={Math.round(cell * 0.66)} />}
          </span>
        ))}
      </span>
    </button>
  )
}
