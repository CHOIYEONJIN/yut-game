// 세로로 들었을 때의 회전 안내. 게임 위를 덮기만 하고 게임은 그대로 둔다
export default function RotateNotice() {
  return (
    <div className="rotate-notice" role="alert">
      <p className="rotate-title">휴대폰을 가로로 돌려 주세요</p>
      <p>남은 시간은 계속 흘러요</p>
    </div>
  )
}
