// 게임 화면의 자리 계산 (화면 크기 → 각 영역의 위치와 크기, px)
// 플레이어 바 높이를 먼저 빼고, 남은 높이에 윷판과 오른쪽 조작부를 맞춘다. 그래서 스크롤이 생기지 않는다.
// 화면(React)도 브라우저도 모르는 순수한 계산이라 자동 검사로 확인한다.

const GAP = 6 // 영역 사이와 화면 가장자리 여백
const LEAVE_H = 44
export const GAUGE_H = 18 // 게이지 막대 자리 (4단계에서 쓴다)

// safe: 노치처럼 피해야 하는 가장자리 폭
export function gameLayout({ width, height, safe = {} }) {
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  const phone = height < 500 // 휴대폰 가로
  const small = height < 350 // 작은 휴대폰이거나 주소창이 보일 때
  const pick = (a, b, c) => (small ? a : phone ? b : c)

  const left = s.left + GAP
  const right = width - s.right - GAP
  const top = s.top + GAP

  // 맨 아래 플레이어 바
  const barH = pick(38, 42, 56)
  const bar = { left, top: height - s.bottom - GAP - barH, width: right - left, height: barH }
  const areaH = bar.top - GAP - top // 윷판과 조작부가 쓸 높이

  // 오른쪽 조작부
  const panelW = Math.round(Math.min(phone ? 196 : 340, Math.max(150, width * 0.23)))
  const panel = { left: right - panelW, top, width: panelW, height: areaH }

  // 윷판, 완주 자리, 출발 대기를 한 덩어리로, 조작부 왼쪽 공간의 가운데에
  const homeW = pick(80, 92, 140)
  const homeH = homeW + 18
  const room = panel.left - GAP - left
  const sideW = homeW * 2 + GAP + 4 // 윷판 오른쪽: 완주 자리 + 출발 대기
  const size = Math.max(0, Math.floor(Math.min(areaH, room - sideW)))
  const boardLeft = left + Math.floor((room - size - sideW) / 2)
  const boardTop = top + Math.floor((areaH - size) / 2)
  const board = { left: boardLeft, top: boardTop, width: size, height: size }

  const sideLeft = boardLeft + size + 4
  // 완주 자리는 도착점 바로 옆, 출발 대기는 그 오른쪽
  const finish = { left: sideLeft, top: boardTop + size - homeH, width: homeW, height: homeH }
  const home = { ...finish, left: sideLeft + homeW + GAP }
  const leave = { left: sideLeft, top: boardTop, width: homeW, height: LEAVE_H }

  // 조작부 안: 차례 22 + 결과 36 + 나무판 + 게이지 + 버튼 + 간격 24
  // 나무판은 조작부 너비의 83%까지만: 낙으로 나간 가락이 오른쪽에 놓일 자리를 남긴다
  const buttonHeight = phone ? 64 : 88
  const matSize = Math.max(0, Math.min(Math.floor(panelW * 0.83), areaH - 22 - 36 - GAUGE_H - buttonHeight - 24))

  return { bar, board, finish, home, leave, panel, buttonHeight, matSize }
}
