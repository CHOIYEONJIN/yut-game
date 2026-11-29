// 앱 전체: 닉네임 → 서버 연결 → 서버가 알려 준 위치(입구/빠른대전/친선대전 방/게임)에 맞는 화면
import { useState } from 'react'
import { getIdentity, saveName } from './net/identity.js'
import { useServer } from './net/useServer.js'
import { useAuth, authEnabled } from './net/auth.js'
import NameScreen from './ui/NameScreen.jsx'
import EntranceScreen from './ui/EntranceScreen.jsx'
import QueueScreen from './ui/QueueScreen.jsx'
import RoomScreen from './ui/RoomScreen.jsx'
import ResultScreen from './ui/ResultScreen.jsx'
import GameScreen from './ui/GameScreen.jsx'
import YutTestScreen from './ui/YutTestScreen.jsx'

export default function App() {
  const [identity, setIdentity] = useState(() => getIdentity())
  const auth = useAuth()

  // 개발용 윷 던지기 연습 화면: 주소 뒤에 ?yut-test
  if (new URLSearchParams(window.location.search).has('yut-test')) return <YutTestScreen />

  // 저장된 로그인을 읽는 중
  if (!auth.ready) return <Notice text="로그인 확인 중…" />

  // 손님이고 닉네임이 없으면 닉네임부터 (로그인한 사람은 닉네임을 서버 계정에서 가져온다)
  if (!auth.session && !identity.name) {
    return (
      <NameScreen
        onSave={(name) => {
          saveName(name)
          setIdentity(getIdentity())
        }}
        onSignIn={authEnabled ? auth.signIn : undefined}
      />
    )
  }
  return <Online identity={identity} auth={auth} />
}

// 서버에 연결된 뒤의 화면들
function Online({ identity, auth }) {
  const server = useServer(identity, auth.session)
  const { status, place, send, me } = server

  if (status === 'replaced') return <Notice text="다른 창에서 접속했습니다" />
  if (status === 'waking') return <Notice text="서버를 깨우는 중…" sub="처음 접속하면 1분쯤 걸릴 수 있어요" />
  if (status === 'connecting' || !place) return <Notice text="서버에 연결하는 중…" />

  // 처음 로그인한 사람: 게임에서 쓸 닉네임을 정한다 (계정에 저장)
  if (me?.loggedIn && !me.nickname) {
    return <NameScreen account onSave={(name) => send('profile:name', { name })} />
  }

  if (server.gameOver) return <ResultScreen winner={server.gameOver.winner} onBack={server.clearGameOver} />

  if (server.resumeOffer) {
    return (
      <div className="setup">
        <h1 className="title">진행 중인 게임이 있어요</h1>
        <div className="button-row">
          <button type="button" className="primary" onClick={() => send('game:resume')}>
            이어하기
          </button>
          <button type="button" className="chip" onClick={() => send('game:leave')}>
            나가기
          </button>
        </div>
      </div>
    )
  }

  if (place === 'queue') {
    return <QueueScreen view={server.queue} onBots={() => send('queue:bots')} onLeave={() => send('queue:leave')} />
  }
  if (place === 'room') {
    return (
      <RoomScreen
        view={server.room}
        onStart={() => send('room:start')}
        onLeave={() => send('room:leave')}
        onBot={(add) => send('room:bot', { add })}
      />
    )
  }
  if (place === 'game') {
    if (!server.game) return <Notice text="게임을 불러오는 중…" />
    return (
      <GameScreen
        view={server.game}
        mySeat={server.game.mySeat}
        onAction={(action) => send('game:action', { action })}
        onLeave={() => send('game:leave')}
      />
    )
  }
  return (
    <EntranceScreen
      name={me?.loggedIn ? me.nickname : identity.name}
      loggedIn={Boolean(me?.loggedIn)}
      onSignIn={authEnabled && me?.authEnabled ? auth.signIn : undefined}
      onSignOut={auth.signOut}
      error={server.roomError}
      onQuick={(size) => send('queue:join', { size })}
      onCreate={() => send('room:create')}
      onJoin={(code) => send('room:join', { code })}
    />
  )
}

// 가운데에 안내 글 하나만 보여 주는 화면
function Notice({ text, sub }) {
  return (
    <div className="setup" role="status">
      <h1 className="title">{text}</h1>
      {sub && <p className="hint">{sub}</p>}
    </div>
  )
}
