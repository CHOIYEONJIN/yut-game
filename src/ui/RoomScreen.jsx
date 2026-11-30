// 대기실(공개방, 비공개방): 초대코드와 자리 네 장. 방장은 빈자리에 컴퓨터를 넣거나 빼고,
// 사람과 컴퓨터를 합쳐 2명 이상이면 시작한다.
import { PLAYER_COLORS } from '../rules/game.js'
import { Fit, Plank, PlankButton, Tiles } from './Plank.jsx'
import { roomLayout } from './lobbyLayout.js'
import { recordLabel } from './record.js'
import NoticeScreen from './NoticeScreen.jsx'
import PieceIcon from './PieceIcon.jsx'

const SEATS = 4

// 아래쪽 안내 글
function hintText(view, isHost, total) {
  if (!isHost) return '방장이 시작하기를 기다리는 중이에요'
  if (total < 2) return '친구를 부르거나 컴퓨터를 넣으면 시작할 수 있어요'
  return view.isPublic ? '빠른 대전이나 초대코드로 친구가 들어올 수 있어요' : '초대코드를 아는 친구만 들어올 수 있어요'
}

// onBot(add): 방장이 컴퓨터를 넣거나(true) 뺀다(false)
export default function RoomScreen({ view, onStart, onLeave, onBot }) {
  if (!view) return <NoticeScreen text="방에 들어가는 중…" />
  const isHost = view.myIndex === view.hostIndex
  const bots = view.bots ?? 0
  const total = view.players.length + bots // 사람 + 컴퓨터
  return (
    <Fit>
      {(fit) => {
        const at = roomLayout(fit)
        return (
          <>
            <PlankButton box={at.leave} tone="night" label="나가기" onClick={onLeave} />
            <Plank box={at.title} tone="red" seed={4} className="room-title">
              <h1>{view.isPublic ? '공개방' : '비공개방'}</h1>
            </Plank>
            <div className="room-code" style={at.code} role="img" aria-label={`초대코드 ${view.code.split('').join(' ')}`}>
              <span>초대코드</span>
              <Tiles text={view.code} small />
            </div>
            {Array.from({ length: SEATS }, (_, i) => (
              <Seat key={i} box={at.seats[i]} index={i} view={view} bots={bots} isHost={isHost} onBot={onBot} />
            ))}
            <p className="room-hint" style={at.hint} role="status">
              <span>{hintText(view, isHost, total)}</span>
            </p>
            {isHost && (
              <PlankButton box={at.start} tone="red" seed={6} label="시작" sub={total >= 2 ? `${total}명이서` : undefined} big disabled={total < 2} onClick={onStart} />
            )}
          </>
        )
      }}
    </Fit>
  )
}

// 자리 한 장: 사람 → 컴퓨터 → 빈자리 순서
function Seat({ box, index, view, bots, isHost, onBot }) {
  const person = view.players[index]
  const botNumber = index - view.players.length + 1
  const bot = person === undefined && botNumber <= bots
  if (person === undefined && !bot) {
    return (
      <Plank box={box} tone="night" snow={false} seed={index + 1} className="seat empty">
        <span className="seat-name">빈자리</span>
        {isHost && (
          <button type="button" className="seat-button" aria-label="컴퓨터 넣기" onClick={() => onBot(true)}>
            컴퓨터 넣기
          </button>
        )}
      </Plank>
    )
  }
  const badge = bot ? '' : [index === view.hostIndex ? '방장' : '', index === view.myIndex ? '나' : ''].filter(Boolean).join(' · ')
  return (
    <Plank box={box} tone="hanji" seed={index + 1} className="seat on">
      {badge && <span className="seat-badge">{badge}</span>}
      {bot && isHost && botNumber === bots && (
        <button type="button" className="seat-button remove" aria-label={`컴퓨터${botNumber} 빼기`} onClick={() => onBot(false)}>
          빼기
        </button>
      )}
      <PieceIcon color={PLAYER_COLORS[index]} owner={index} size={Math.round(Math.min(box.height * 0.34, 76))} />
      <span className="seat-name">{bot ? `컴퓨터${botNumber}` : person}</span>
      <span className="seat-record">{bot ? '컴퓨터' : recordLabel(view.records?.[index])}</span>
    </Plank>
  )
}
