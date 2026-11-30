// 초대코드로 입장: 폰 키패드(PC는 키보드)로 네 글자를 넣는다
// 닉네임 화면처럼 폰 방향을 그대로 쓴다. 가로로 들면 가로 키패드, 세로로 들면 세로 키패드가 나온다.
import { useState } from 'react'
import { useUpright } from './Stage.jsx'
import { CODE_LENGTH, cleanCode } from './code.js'

// 서버가 보낸 에러 코드를 화면 문구로 바꾼다
const ROOM_ERRORS = {
  NOT_FOUND: '없는 초대코드예요',
  FULL: '방이 꽉 찼어요 (4명)',
  STARTED: '이미 시작한 방이에요',
}

export default function CodeScreen({ error, onJoin, onBack }) {
  useUpright()
  const [text, setText] = useState('')
  const [edited, setEdited] = useState(false) // 틀렸다는 안내를 본 뒤 글자를 고쳤는지
  const code = cleanCode(text)
  const ready = code.length === CODE_LENGTH
  const showError = Boolean(error) && !edited

  const change = (e) => {
    // 글자를 조합하는 중(키패드가 글자를 만드는 중)에는 건드리지 않고, 다 만든 뒤에 정리한다
    setText(e.nativeEvent.isComposing ? e.target.value : cleanCode(e.target.value))
    setEdited(true)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!ready) return
    setEdited(false)
    onJoin(code)
  }

  return (
    <div className="name-screen code-screen">
      <form className="name-card" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onBack()}>
        <h1 className="name-logo">초대코드</h1>
        <input
          className="code-input"
          value={text}
          autoFocus
          aria-label="초대코드"
          placeholder="4F7K"
          inputMode="email" // 영어 키패드가 먼저 나오게
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          onChange={change}
          onCompositionEnd={(e) => setText(cleanCode(e.currentTarget.value))}
        />
        <p className={showError ? 'code-message bad' : 'code-message'} role="status">
          {showError ? ROOM_ERRORS[error] ?? '들어갈 수 없어요' : '친구가 알려준 네 글자를 넣어 주세요'}
        </p>
        <div className="code-buttons">
          <button type="button" aria-label="뒤로" className="code-back" onClick={onBack}>
            뒤로
          </button>
          <button type="submit" aria-label="입장" className="name-enter" disabled={!ready}>
            입장
          </button>
        </div>
      </form>
    </div>
  )
}
