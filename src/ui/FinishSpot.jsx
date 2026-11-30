// 완주 자리: 고른 말이 완주할 수 있을 때만 출발 대기 위에 나타난다
// target: 갈 수 있는 곳 중 완주 항목 { key, resultLabel, label } (없으면 아무것도 그리지 않는다)
export default function FinishSpot({ target, onClick }) {
  if (!target) return null
  return (
    <button type="button" className="finish-spot" aria-label={target.label} onClick={() => onClick?.(target.key)}>
      <span>완주</span>
      <span className="finish-result">{target.resultLabel}</span>
    </button>
  )
}
