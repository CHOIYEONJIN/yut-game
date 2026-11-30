// 초대코드로 입장: 게임 안의 글자판으로 네 글자를 누른다 (PC에서는 키보드도 된다)
import { useEffect, useState } from 'react'
import { Fit, Plank, PlankButton, Tiles } from './Plank.jsx'
import { codeLayout } from './lobbyLayout.js'
import { CODE_KEYS, CODE_LENGTH, pressCode } from './codePad.js'

// 서버가 보낸 에러 코드를 화면 문구로 바꾼다
const ROOM_ERRORS = {
  NOT_FOUND: '없는 초대코드예요',
  FULL: '방이 꽉 찼어요 (4명)',
  STARTED: '이미 시작한 방이에요',
}

export default function CodeScreen({ error, onJoin, onBack }) {
  const [code, setCode] = useState('')
  const [edited, setEdited] = useState(false) // 틀렸다는 안내를 본 뒤 글자를 고쳤는지
  const ready = code.length === CODE_LENGTH
  const showError = Boolean(error) && !edited

  const press = (key) => {
    setCode((c) => pressCode(c, key))
    setEdited(true)
  }
  const join = () => {
    if (!ready) return
    setEdited(false)
    onJoin(code)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') onBack()
      else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') join()
      else if (e.key.length === 1 || e.key === 'Backspace') press(e.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const message = showError ? ROOM_ERRORS[error] ?? '들어갈 수 없어요' : ready ? '이제 입장을 누르세요' : '글자판을 누르세요'
  return (
    <Fit>
      {(fit) => {
        const at = codeLayout(fit)
        return (
          <>
            <PlankButton box={at.back} tone="night" label="뒤로" onClick={onBack} />
            <Plank box={at.card} tone="hanji" seed={3} className="code-card">
              <span className="code-title">초대코드</span>
              <Tiles text={code} />
              <span className={showError ? 'code-message bad' : 'code-message'} role="status">
                {message}
              </span>
            </Plank>
            {CODE_KEYS.map((key, i) => (
              <button key={key} type="button" aria-label={key} className="code-key" style={at.keys[i]} onClick={() => press(key)}>
                {key}
              </button>
            ))}
            <PlankButton box={at.erase} tone="night" label="지우기" onClick={() => press('Backspace')} />
            <PlankButton box={at.enter} tone="red" label="입장" disabled={!ready} onClick={join} />
          </>
        )
      }}
    </Fit>
  )
}
