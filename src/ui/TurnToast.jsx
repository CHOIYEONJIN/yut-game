// 차례가 나에게 넘어왔을 때 윷판 가운데에 잠깐 뜨는 "내 차례예요!" (누르기를 막지 않고 저절로 사라진다)
import { useEffect, useRef, useState } from 'react'
import { shouldAnnounce } from './turnToast.js'

const TOAST_MS = 1500

export default function TurnToast({ current, phase, auto, mySeat }) {
  const prev = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (shouldAnnounce(prev.current, { current, phase, auto }, mySeat)) setVisible(true)
    else if (current !== mySeat || phase === 'over') setVisible(false)
    prev.current = current
  }, [current, phase, auto, mySeat])
  useEffect(() => {
    if (!visible) return
    const id = setTimeout(() => setVisible(false), TOAST_MS)
    return () => clearTimeout(id)
  }, [visible])
  return (
    <div className="turn-toast-box" role="status">
      {visible && <span className="turn-toast">내 차례예요!</span>}
    </div>
  )
}
