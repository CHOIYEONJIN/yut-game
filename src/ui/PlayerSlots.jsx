// 대기 화면의 자리 목록: 들어온 사람 → 컴퓨터 → 빈자리 순서
// - players: 사람 이름 목록, records: 사람마다 승률 정보 (players와 같은 순서)
// - notes: 사람마다 붙일 글 (예: '방장 · 나')
// - max: 자리 수 (빠른대전은 고른 인원, 친선대전은 4)
// - bots: 컴퓨터 수 (친선대전에서 방장이 넣은 만큼)
// - onAddBot, onRemoveBot: 있으면(방장) 빈자리에 [컴퓨터 넣기], 컴퓨터 자리에 [빼기] 버튼을 보여 준다
import { PLAYER_COLORS } from '../rules/game.js'
import { recordLabel } from './record.js'

export default function PlayerSlots({ players, notes = [], records = [], max = 4, bots = 0, onAddBot, onRemoveBot }) {
  return (
    <ul className="slots-list">
      {Array.from({ length: max }, (_, i) => {
        // 사람 자리
        if (i < players.length) {
          return (
            <li key={i} className="slot-row">
              <span className="dot" style={{ background: PLAYER_COLORS[i] }} aria-hidden="true" />
              {players[i]}
              {notes[i] && <span className="waiting-badge">{notes[i]}</span>}
              {recordLabel(records[i]) && <span className="slot-record">{recordLabel(records[i])}</span>}
            </li>
          )
        }
        // 컴퓨터 자리
        const botNumber = i - players.length + 1
        if (botNumber <= bots) {
          return (
            <li key={i} className="slot-row bot">
              <span aria-label="컴퓨터">🤖</span>
              컴퓨터{botNumber}
              {onRemoveBot && botNumber === bots && (
                <button type="button" className="chip small slot-action" onClick={onRemoveBot}>
                  빼기
                </button>
              )}
            </li>
          )
        }
        // 빈자리
        return (
          <li key={i} className="slot-row empty">
            <span className="dot" style={{ background: 'transparent' }} aria-hidden="true" />
            빈자리
            {onAddBot && (
              <button type="button" className="chip small slot-action" onClick={onAddBot}>
                컴퓨터 넣기
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
