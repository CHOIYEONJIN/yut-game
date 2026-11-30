// 게임 안의 확인 창. 브라우저의 확인 창은 전체화면을 풀고, 돌려 그린 화면에서는 옆으로 누워서 직접 만든다
import { useEffect, useRef } from 'react'

export default function ConfirmDialog({ text, yes, no, onYes, onNo }) {
  const noRef = useRef(null)
  useEffect(() => noRef.current?.focus(), [])
  return (
    <div className="dialog-back" onClick={(e) => e.target === e.currentTarget && onNo()} onKeyDown={(e) => e.key === 'Escape' && onNo()}>
      <div className="dialog" role="alertdialog" aria-label={text}>
        <p>{text}</p>
        <div className="dialog-buttons">
          <button type="button" ref={noRef} onClick={onNo}>
            {no}
          </button>
          <button type="button" className="danger" onClick={onYes}>
            {yes}
          </button>
        </div>
      </div>
    </div>
  )
}
