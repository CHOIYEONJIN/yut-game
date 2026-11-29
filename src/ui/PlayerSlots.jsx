// 대기 화면의 4자리 목록 (들어온 사람 + 빈자리)
// records: 사람마다 승률 정보 (players와 같은 순서). 이름 옆에 '승률 62% (8승 5패)' / '첫 게임' / '손님'
import { PLAYER_COLORS } from '../rules/game.js'
import { recordLabel } from './record.js'

const MAX = 4

export default function PlayerSlots({ players, notes = [], records = [] }) {
  return (
    <ul className="slots-list">
      {Array.from({ length: MAX }, (_, i) => (
        <li key={i} className={players[i] ? 'slot-row' : 'slot-row empty'}>
          <span className="dot" style={{ background: players[i] ? PLAYER_COLORS[i] : 'transparent' }} aria-hidden="true" />
          {players[i] ?? '빈자리'}
          {notes[i] && <span className="waiting-badge">{notes[i]}</span>}
          {players[i] && recordLabel(records[i]) && <span className="slot-record">{recordLabel(records[i])}</span>}
        </li>
      ))}
    </ul>
  )
}
