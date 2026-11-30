// 휴대폰에서 화면을 처음 누를 때 전체화면으로 바꾸고 가로로 잠근다
// 브라우저 규칙상 들어오자마자는 안 되고, 사람이 한 번 눌러야 한다.
// 아이폰 사파리는 웹페이지 전체화면이 없어서 아무 일도 하지 않는다 (홈 화면에 추가하면 전체화면으로 열린다)

const MAX_TRIES = 3

// 누를 때마다 부를 함수를 만든다. target: 누른 요소
export function createFullscreen(win = window) {
  let done = false
  let tries = 0
  return async function tap(target) {
    const root = win.document.documentElement
    if (done || tries >= MAX_TRIES || !root.requestFullscreen || win.document.fullscreenElement) return
    if (!win.matchMedia?.('(pointer: coarse)').matches) return // PC
    if (win.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return // 홈 화면에서 연 앱
    if (target?.closest?.('input, .login')) return // 글자를 넣거나 로그인하러 가는 중에는 화면을 바꾸지 않는다
    tries++
    try {
      await root.requestFullscreen({ navigationUI: 'hide' })
      done = true // 한 번 성공하면, 사용자가 나가더라도 다시 강요하지 않는다
    } catch {
      return
    }
    try {
      await win.screen.orientation.lock('landscape')
    } catch {
      // 잠글 수 없는 기기에서는 화면을 돌려 그리는 것(Stage.jsx)으로 충분하다
    }
  }
}

export function installFullscreen(win = window) {
  const tap = createFullscreen(win)
  win.addEventListener('click', (e) => tap(e.target), true)
}
