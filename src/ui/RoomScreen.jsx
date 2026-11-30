// 방 화면(공개방, 비공개방): 초대코드를 크게 보여 주고, 들어온 사람과 컴퓨터를 보여 준다.
// 방장은 빈자리에 컴퓨터를 넣거나 뺄 수 있고, 사람과 컴퓨터를 합쳐 2명 이상이면 시작한다.
import PlayerSlots from './PlayerSlots.jsx'

// onBot(add): 방장이 컴퓨터를 넣거나(true) 뺀다(false)
export default function RoomScreen({ view, onStart, onLeave, onBot }) {
  if (!view) return <p className="setup hint">방에 들어가는 중…</p>
  const isHost = view.myIndex === view.hostIndex
  const bots = view.bots ?? 0
  const total = view.players.length + bots // 사람 + 컴퓨터
  const notes = view.players.map((_, i) => [i === view.hostIndex ? '방장' : '', i === view.myIndex ? '나' : ''].filter(Boolean).join(' · '))

  return (
    <div className="setup">
      <h1 className="title">{view.isPublic ? '공개방' : '비공개방'}</h1>
      <p className="hint">
        {view.isPublic ? '빠른 대전이나 이 초대코드로 들어올 수 있어요' : '이 초대코드를 아는 친구만 들어올 수 있어요'}
      </p>
      <p className="invite-code" aria-label={`초대코드 ${view.code.split('').join(' ')}`}>
        {view.code}
      </p>
      <PlayerSlots
        players={view.players}
        notes={notes}
        records={view.records}
        bots={bots}
        onAddBot={isHost ? () => onBot(true) : undefined}
        onRemoveBot={isHost ? () => onBot(false) : undefined}
      />
      <div className="button-row">
        {isHost ? (
          <button type="button" className="primary" disabled={total < 2} onClick={onStart}>
            시작
          </button>
        ) : (
          <p className="hint">방장이 시작하기를 기다리는 중이에요.</p>
        )}
        <button type="button" className="chip" onClick={onLeave}>
          나가기
        </button>
      </div>
      {isHost && total < 2 && <p className="hint">친구를 부르거나 빈자리에 컴퓨터를 넣으면 시작할 수 있어요.</p>}
    </div>
  )
}
