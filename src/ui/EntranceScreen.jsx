// 로비: 방 만들기(공개/비공개) · 빠른 대전 · 초대코드로 입장
import { useState } from 'react'
import LoginButtons from './LoginButtons.jsx'

// 서버가 보낸 에러 코드를 화면 문구로 바꾼다
const ROOM_ERRORS = {
  NOT_FOUND: '없는 초대코드예요',
  FULL: '방이 꽉 찼어요 (4명)',
  STARTED: '이미 게임을 시작한 방이에요',
}

// onCreate(isPublic): 방 만들기, onQuick(): 빠른 대전, onJoin(code): 초대코드로 입장
// loggedIn: 로그인했는지, onSignIn: 로그인 버튼(로그인을 쓸 수 있을 때만), onSignOut: 로그아웃
// startMenu: 처음에 펼쳐 둘 메뉴 (null이면 버튼 세 개, 'create' 방 만들기, 'code' 초대코드로 입장)
export default function EntranceScreen({ name, error, onQuick, onCreate, onJoin, loggedIn = false, onSignIn, onSignOut, startMenu = null }) {
  const [menu, setMenu] = useState(startMenu)
  const [code, setCode] = useState('')

  const join = (e) => {
    e.preventDefault()
    if (code.trim()) onJoin(code.trim().toUpperCase())
  }
  const back = (
    <button type="button" className="chip" onClick={() => setMenu(null)}>
      뒤로
    </button>
  )

  return (
    <div className="setup">
      <h1 className="title">윷놀이</h1>
      <p className="hint">{name}님, 어떻게 할까요?</p>

      {menu === null && (
        <div className="menu">
          <button type="button" className="primary" onClick={() => setMenu('create')}>
            방 만들기
          </button>
          <button type="button" className="primary" onClick={() => onQuick()}>
            빠른 대전
          </button>
          <button type="button" className="primary" onClick={() => setMenu('code')}>
            초대코드로 입장
          </button>
        </div>
      )}

      {/* 방 만들기: 공개/비공개만 고른다. 인원은 방에서 방장이 컴퓨터를 넣고 빼서 조절한다 */}
      {menu === 'create' && (
        <div className="menu">
          <button type="button" className="primary" onClick={() => onCreate(true)}>
            공개방
          </button>
          <p className="hint">누구나 들어올 수 있어요. 초대코드로 친구도 부를 수 있어요.</p>
          <button type="button" className="primary" onClick={() => onCreate(false)}>
            비공개방
          </button>
          <p className="hint">초대코드를 아는 친구만 들어올 수 있어요.</p>
          {back}
        </div>
      )}

      {menu === 'code' && (
        <div className="menu">
          <form className="code-form" onSubmit={join}>
            <input
              value={code}
              maxLength={4}
              placeholder="예: 4F7K"
              aria-label="초대코드"
              autoComplete="off"
              autoFocus
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
            <button type="submit" className="primary" disabled={!code.trim()}>
              입장
            </button>
          </form>
          {error && (
            <p className="message" role="alert">
              {ROOM_ERRORS[error] ?? '들어갈 수 없어요'}
            </p>
          )}
          {back}
        </div>
      )}
      {/* 로그인 상태: 로그인했으면 로그아웃, 손님이면 로그인 권하기 (입구에서만) */}
      {loggedIn ? (
        <p className="hint login-status">
          로그인됨 ·{' '}
          <button type="button" className="chip small" onClick={onSignOut}>
            로그아웃
          </button>
        </p>
      ) : (
        onSignIn && (
          <div className="login-box">
            <p className="hint">로그인하면 승률이 기록돼요</p>
            <LoginButtons onSignIn={onSignIn} />
          </div>
        )
      )}
    </div>
  )
}
