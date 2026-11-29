// 결과 화면: 우승자를 보여 준다 (사람이 모두 나가 끝난 게임이면 winner가 null)
import PieceIcon from './PieceIcon.jsx'
import { PLAYER_COLORS } from '../rules/game.js'

export default function ResultScreen({ winner, onBack }) {
  return (
    <div className="result">
      {winner ? (
        <>
          {/* 우승자의 말 (색으로 플레이어 번호를 찾아 무늬도 같이 보여 준다) */}
          <span className="result-stone">
            <PieceIcon color={winner.color} owner={Math.max(0, PLAYER_COLORS.indexOf(winner.color))} size={78} />
          </span>
          <h1 className="title">{winner.name} 우승!</h1>
          <p>말 4개를 가장 먼저 모두 완주시켰습니다.</p>
        </>
      ) : (
        <h1 className="title">게임이 끝났습니다</h1>
      )}
      <button type="button" className="primary" onClick={onBack}>
        입구로
      </button>
    </div>
  )
}
