// 닉네임 정하기
// - 손님: 처음 한 번만. 이 기기가 기억한다. 아래에 카카오·구글 로그인 버튼도 보여 준다 (onSignIn이 있을 때)
// - 로그인한 사람(account): 처음 로그인했을 때 게임에서 쓸 닉네임을 정한다. 계정에 저장되어 다른 기기에서도 같다
// 한글은 폰 키보드가 꼭 필요해서, 이 화면만 폰 방향을 그대로 쓴다 (키보드가 옆으로 눕지 않게)
import { useState } from 'react'
import { useUpright } from './Stage.jsx'
import LoginButtons from './LoginButtons.jsx'

export default function NameScreen({ onSave, account = false, onSignIn }) {
  useUpright()
  const [name, setName] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const text = name.trim()
    if (text) onSave(text)
  }

  return (
    <div className="name-screen">
      <form className="name-card" onSubmit={submit}>
        <h1 className="name-logo">윷놀이</h1>
        <label className="name-field">
          <span>{account ? '게임에서 쓸 닉네임을 정해 주세요 (최대 10글자)' : '닉네임을 정해 주세요 (최대 10글자)'}</span>
          <input value={name} maxLength={10} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="submit" className="name-enter" disabled={!name.trim()}>
          들어가기
        </button>
        {onSignIn && (
          <div className="name-login">
            <p>로그인하면 승률이 기록돼요</p>
            <LoginButtons onSignIn={onSignIn} />
          </div>
        )}
      </form>
    </div>
  )
}
