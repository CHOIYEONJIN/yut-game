// 말이 한 칸씩 움직이는 연출의 순서와 시간
// 화면(그리기)과 서버(그동안 기다리기)가 같은 값을 쓰도록 여기 한 곳에 둔다.

export const STEP_MS = 300 // 한 칸 움직이는 시간
export const MOVE_END_MS = 300 // 도착한 뒤 잠깐 (잡기, 업기를 알아볼 시간)

// 이동 기록(lastMove) → 말이 차례로 서는 곳들. 완주하면 마지막은 'exit'(판 밖)
export function moveFrames({ from, path, finishes }) {
  return [from, ...path, ...(finishes ? ['exit'] : [])]
}

// 이동 연출에 걸리는 시간 (밀리초)
export function moveMs(move, stepMs = STEP_MS, endMs = MOVE_END_MS) {
  return (moveFrames(move).length - 1) * stepMs + endMs
}
