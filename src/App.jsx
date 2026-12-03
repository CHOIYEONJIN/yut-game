// 앱 전체: 닉네임 → 서버 연결 → 서버가 알려 준 위치(로비/방/게임)에 맞는 화면
import { useState } from 'react'
import { getIdentity, saveName } from './net/identity.js'
import { useServer } from './net/useServer.js'
import { useAuth, authEnabled } from './net/auth.js'
import NameScreen from './ui/NameScreen.jsx'
import EntranceScreen from './ui/EntranceScreen.jsx'
import RoomScreen from './ui/RoomScreen.jsx'
import ResultScreen from './ui/ResultScreen.jsx'
import NoticeScreen from './ui/NoticeScreen.jsx'
import GameScreen from './ui/GameScreen.jsx'
import YutTestScreen from './ui/YutTestScreen.jsx'
import { isInVillage, exitToVillage } from './net/village.js'

// 맵(눈꽃마을) 안에서 열렸으면 입구에 "마을로" 버튼을 단다 (주소로 바로 열면 없음)
const onVillage = isInVillage() ? () => exitToVillage() : undefined

export default function App() {
  const [identity, setIdentity] = useState(() => getIdentity())
  const auth = useAuth()

  // 개발용 윷 던지기 연습 화면: 주소 뒤에 ?yut-test
  if (new URLSearchParams(window.location.search).has('yut-test')) return <YutTestScreen />

  // 저장된 로그인을 읽는 중
  if (!auth.ready) return <NoticeScreen text="로그인 확인 중…" />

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

  if (status === 'replaced') return <NoticeScreen text="다른 창에서 접속했습니다" />
  if (status === 'waking') return <NoticeScreen text="서버를 깨우는 중…" sub="처음 접속하면 1분쯤 걸릴 수 있어요" />
  if (status === 'connecting' || !place) return <NoticeScreen text="서버에 연결하는 중…" />

  // 처음 로그인한 사람: 게임에서 쓸 닉네임을 정한다 (계정에 저장)
  if (me?.loggedIn && !me.nickname) {
    return <NameScreen account onSave={(name) => send('profile:name', { name })} />
  }

  if (server.gameOver) return <ResultScreen winner={server.gameOver.winner} onBack={server.clearGameOver} />

  if (server.resumeOffer) {
    return (
      <NoticeScreen
        text="진행 중인 게임이 있어요"
        actions={[
          ['이어하기', () => send('game:resume')],
          ['나가기', () => send('game:leave')],
        ]}
      />
    )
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
    if (!server.game) return <NoticeScreen text="게임을 불러오는 중…" />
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
      onVillage={onVillage}
      error={server.roomError}
      onQuick={() => send('quick:join')}
      onCreate={(isPublic) => send('room:create', { isPublic })}
      onJoin={(code) => send('room:join', { code })}
    />
  )
}
