// 오른쪽 조작부: 차례와 남은 시간 → 쓸 수 있는 결과 → 나무판 → 게이지 자리 → 큰 버튼 자리
// stage: 'throw'(던지기) | 'pick'(말 고르기) | 'target'(갈 곳 고르기) | 'wait'(기다림)
// message: 규칙 안내(낙, 잡기 등). 바뀐 뒤 잠깐만 나무판 위에 보인다. messageKey가 바뀌면 같은 문구도 다시 보인다
// sticksProps: YutSticks에 그대로 넘기는 값, matSize: 나무판 크기, buttonHeight: 버튼 높이 (px)
import { useEffect, useState } from 'react'
import YutSticks from './YutSticks.jsx'
import { RESULT_LABELS } from '../rules/yut.js'
import { GAUGE_H } from './gameLayout.js'

const MESSAGE_MS = 2000

export default function ThrowPanel({ title, seconds, auto, message, messageKey, pool, stage, sticksProps, matSize, buttonHeight, onThrow, onCancel, waitingText }) {
  return (
    <>
      <div className="panel-head">
        <span className="panel-title">{title}</span>
        {seconds !== null && seconds !== undefined && !auto && (
          <span className={seconds <= 10 ? 'time-left urgent' : 'time-left'} role="timer">
            {seconds}초
          </span>
        )}
      </div>

      {/* 모인 결과: 보여 주기만 한다. 어떤 결과를 쓸지는 갈 자리를 누르면 정해진다 */}
      <div className={pool.length >= 4 ? 'pool-line many' : 'pool-line'} aria-label="모인 결과">
        {pool.map((r, i) => (
          <span key={i} className="chip static">
            {RESULT_LABELS[r]}
          </span>
        ))}
      </div>

      <div className="plate" style={{ width: matSize, height: matSize }}>
        <YutSticks {...sticksProps} size={matSize} />
        <div className="plate-notes">
          {auto && <span className="auto-note">자동 진행 중</span>}
          {message && <Flash key={`${messageKey}-${message}`} text={message} />}
        </div>
      </div>

      {/* 게이지 막대가 들어갈 자리 (4단계) */}
      <div className="gauge-space" style={{ height: GAUGE_H }} />

      <div className="action" style={{ height: buttonHeight }}>
        {stage === 'throw' && (
          <button type="button" className="primary throw" onClick={onThrow}>
            윷 던지기
          </button>
        )}
        {stage === 'pick' && <p className="say">움직일 말을 고르세요</p>}
        {stage === 'target' && (
          <button type="button" className="chip cancel" onClick={onCancel}>
            다른 말 고르기
          </button>
        )}
        {stage === 'wait' && <p className="say">{waitingText}</p>}
      </div>
    </>
  )
}

// 잠깐 보였다 사라지는 안내 문구
function Flash({ text }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), MESSAGE_MS)
    return () => clearTimeout(id)
  }, [])
  return (
    <span className="message" role="status">
      {visible ? text : ''}
    </span>
  )
}
