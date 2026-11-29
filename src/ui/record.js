// 대기실에서 이름 옆에 보여 줄 승률 글자
// record: 서버가 보낸 승률 정보
//   - 손님: { guest: true } → '손님'
//   - 로그인: { wins, losses } → 기록이 없으면 '첫 게임', 있으면 '승률 62% (8승 5패)'
//   - 모름(컴퓨터 자리 등): null → ''
export function recordLabel(record) {
  if (!record) return ''
  if (record.guest) return '손님'
  const total = record.wins + record.losses
  if (total === 0) return '첫 게임'
  const rate = Math.round((record.wins / total) * 100)
  return `승률 ${rate}% (${record.wins}승 ${record.losses}패)`
}
