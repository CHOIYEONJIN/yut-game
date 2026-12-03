// 로비: 빠른 대전 · 방 만들기(공개/비공개) · 초대코드로 입장
import { useState } from 'react'
import { PLAYER_COLORS } from '../rules/game.js'
import { Fit, Plank, PlankButton } from './Plank.jsx'
import { lobbyLayout } from './lobbyLayout.js'
import CodeScreen from './CodeScreen.jsx'
import LoginButtons from './LoginButtons.jsx'
import PieceIcon from './PieceIcon.jsx'
import YutSticks from './YutSticks.jsx'

// 현판 아래에 놓인 윷가락과 말 (장식). 말 자리는 윷판 크기에 대한 비율
const DECO_STICKS = { faces: [true, false, true, true], out: [false, false, false, false] }
const DECO_PIECES = [[-0.38, 0.66], [-0.22, 0.38], [0.96, 0.38], [1.12, 0.66]]

// onCreate(isPublic): 방 만들기, onQuick(): 빠른 대전, onJoin(code): 초대코드로 입장
// loggedIn: 로그인했는지, onSignIn: 로그인 버튼(로그인을 쓸 수 있을 때만), onSignOut: 로그아웃
// onVillage: 맵(눈꽃마을) 안에서 열렸을 때만 받는다. 있으면 왼쪽 위에 "← 마을로" 버튼을 놓는다
// startMenu: 처음에 펼쳐 둘 메뉴 (null이면 버튼 세 개, 'create' 방 만들기, 'code' 초대코드로 입장)
export default function EntranceScreen({ startMenu = null, onJoin, error, ...rest }) {
  const [menu, setMenu] = useState(startMenu)
  if (menu === 'code') return <CodeScreen error={error} onJoin={onJoin} onBack={() => setMenu(null)} />
  return <Lobby {...rest} creating={menu === 'create'} setMenu={setMenu} />
}

function Lobby({ name, onQuick, onCreate, loggedIn = false, onSignIn, onSignOut, onVillage, creating, setMenu }) {
  // 방 만들기를 누르면 같은 자리의 팻말이 공개방/비공개방으로 바뀐다. 인원은 대기실에서 방장이 컴퓨터로 조절한다
  const items = creating
    ? [
        { label: '공개방', sub: '누구나 들어와요', icon: 'sun', tone: 'red', onClick: () => onCreate(true) },
        { label: '비공개방', sub: '초대코드로만 들어와요', icon: 'lock', tone: 'wood', onClick: () => onCreate(false) },
        { label: '뒤로', tone: 'night', onClick: () => setMenu(null) },
      ]
    : [
        { label: '빠른 대전', sub: '공개방으로 바로 입장', icon: 'bolt', tone: 'red', onClick: () => onQuick() },
        { label: '방 만들기', sub: '공개방 · 비공개방', icon: 'home', tone: 'wood', onClick: () => setMenu('create') },
        { label: '초대코드로 입장', sub: '친구가 알려준 코드', icon: 'key', tone: 'wood', onClick: () => setMenu('code') },
      ]
  return (
    <Fit>
      {(fit) => {
        const at = lobbyLayout(fit, { village: Boolean(onVillage) })
        return (
          <>
            {onVillage && <PlankButton box={at.village} tone="night" label="← 마을로" onClick={onVillage} />}
            <Plank box={at.name} tone="night" snow={false} className="name-plate">
              <PieceIcon color={PLAYER_COLORS[0]} owner={0} size={26} />
              <span className="name-text">
                <span className="name-main">{name}</span>
                <span className="name-sub">{loggedIn ? '로그인됨 · 승률 기록 중' : onSignIn ? '손님 · 로그인하면 승률 기록' : '손님'}</span>
              </span>
            </Plank>
            <div className="login-corner" style={at.login}>
              {loggedIn ? (
                <button type="button" className="login plain" aria-label="로그아웃" onClick={onSignOut}>
                  로그아웃
                </button>
              ) : (
                onSignIn && <LoginButtons onSignIn={onSignIn} />
              )}
            </div>
            <Plank box={at.logo} tone="red" seed={5} className="logo" style={{ fontSize: Math.round(at.logo.height * 0.6) }}>
              <h1>윷놀이</h1>
            </Plank>
            <div className="lobby-art" style={at.art} aria-hidden="true">
              <YutSticks sticks={DECO_STICKS} rolling={false} rollKey={0} size={at.art.width} />
              {DECO_PIECES.map(([x, y], owner) => (
                <span key={owner} className="art-piece" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
                  <PieceIcon color={PLAYER_COLORS[owner]} owner={owner} size={Math.round(at.art.width * 0.26)} />
                </span>
              ))}
            </div>
            {items.map((item, i) => (
              <PlankButton key={item.label} box={at.buttons[i]} seed={i + 2} {...item} />
            ))}
          </>
        )
      }}
    </Fit>
  )
}
