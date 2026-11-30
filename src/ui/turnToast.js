// "내 차례예요!"를 띄울지 정한다
// prevCurrent: 바로 앞에 보던 차례(처음이면 null), now: { current, phase, auto }, mySeat: 내 자리
export function shouldAnnounce(prevCurrent, { current, phase, auto }, mySeat) {
  return current === mySeat && prevCurrent !== current && !auto && phase !== 'over'
}
