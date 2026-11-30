// 윷 던지기 버튼: 누르고 있는 동안 게이지가 움직이고(onHold), 손을 떼면 던진다. 짧게 눌러도 던진다.
import { useEffect, useMemo, useRef } from 'react'
import { createHold } from './hold.js'

const isKey = (e) => e.key === ' ' || e.key === 'Enter'

export default function ThrowButton({ onHold, onThrow }) {
  // 늘 최신 함수를 부르도록 담아 둔다 (누르는 동안 화면이 다시 그려져도 이어지게)
  const latest = useRef({})
  latest.current = { onHold, onThrow }
  const hold = useMemo(
    () =>
      createHold({
        onThrow: () => latest.current.onThrow?.(),
        onChange: (on) => latest.current.onHold?.(on),
      }),
    [],
  )

  // 창을 바꾸거나 화면이 가려지면, 그리고 버튼이 사라지면(시간 초과 등) 던지지 않고 멈춘다
  useEffect(() => {
    const onVisibility = () => document.hidden && hold.cancel()
    window.addEventListener('blur', hold.cancel)
    window.addEventListener('orientationchange', hold.cancel)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      hold.cancel()
      window.removeEventListener('blur', hold.cancel)
      window.removeEventListener('orientationchange', hold.cancel)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [hold])

  return (
    <button
      type="button"
      className="primary throw"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        // 손가락이 버튼 밖으로 미끄러져도 떼는 것을 알 수 있게 붙잡아 둔다
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // 붙잡을 수 없는 기기에서는 그냥 둔다
        }
        hold.press(e.pointerId)
      }}
      onPointerUp={(e) => hold.release(e.pointerId)}
      onPointerCancel={() => hold.cancel()}
      onKeyDown={(e) => {
        if (!isKey(e)) return
        e.preventDefault()
        hold.press('key')
      }}
      onKeyUp={(e) => {
        if (!isKey(e)) return
        e.preventDefault()
        hold.release('key')
      }}
      // 화면 읽기 프로그램처럼 누름 없이 바로 "클릭"만 보내는 경우 (손가락·마우스 클릭은 detail이 1 이상)
      onClick={(e) => {
        if (e.detail !== 0) return
        hold.press('click')
        hold.release('click')
      }}
      onContextMenu={(e) => e.preventDefault()} // 길게 눌렀을 때 메뉴가 뜨지 않게
    >
      윷 던지기
    </button>
  )
}
