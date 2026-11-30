// 완주 팻말: 고른 말이 완주할 수 있을 때만 도착점 바로 옆에 나타난다 (평소에는 아무것도 없다)
// target: 갈 수 있는 곳 중 완주 항목 { key, resultLabel, label }, width·height: 팻말 크기(px)
import { plankImage } from './plankArt.js'

export default function FinishSpot({ target, onClick, width, height }) {
  if (!target) return null
  return (
    <button
      type="button"
      className="finish-spot"
      aria-label={target.label}
      style={{ '--plank': plankImage(width, height, { tone: 'red', snow: true, seed: 7 }), fontSize: Math.round(width * 0.36) }}
      onClick={() => onClick?.(target.key)}
    >
      <span>완주!</span>
      <span className="finish-result">{target.resultLabel}</span>
    </button>
  )
}
