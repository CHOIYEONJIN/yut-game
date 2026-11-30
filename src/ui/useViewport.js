// 지금 화면의 크기, 노치(피해야 하는 가장자리), 손가락으로 쓰는 기기인지를 알려 주는 훅
// 그리고 세로로 든 휴대폰에서도 무조건 가로로 보이게 하는 계산
import { useEffect, useState } from 'react'

// 실제 화면(raw) → 우리가 그릴 화면.
// 휴대폰·태블릿을 세로로 들었으면 가로세로를 바꿔서 그리고, 통째로 오른쪽으로 90도 돌린다 (PC의 좁고 긴 창은 돌리지 않는다).
// upright: 닉네임 입력처럼 폰 키보드를 쓰는 화면이라 돌리지 않아야 하는지
export function orient(raw, upright) {
  const rotated = !upright && raw.touch && raw.height > raw.width
  if (!rotated) return { ...raw, rotated }
  const s = raw.safe
  // 오른쪽으로 90도 돌리면: 휴대폰의 위 → 화면의 왼쪽, 오른쪽 → 위, 아래 → 오른쪽, 왼쪽 → 아래
  return { ...raw, width: raw.height, height: raw.width, safe: { left: s.top, top: s.right, right: s.bottom, bottom: s.left }, rotated }
}

// 화면 전체를 감싸는 상자의 크기와 돌림
export function stageStyle({ width, height, rotated }) {
  return { width, height, transform: rotated ? `translateX(${height}px) rotate(90deg)` : undefined, '--stage-h': `${height}px` }
}

// 노치 폭은 CSS(env)로만 알 수 있어서, 보이지 않는 요소에 여백으로 넣고 그 값을 읽는다
function readSafeArea() {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const px = (value) => Math.ceil(parseFloat(value) || 0)
  const safe = { top: px(style.paddingTop), right: px(style.paddingRight), bottom: px(style.paddingBottom), left: px(style.paddingLeft) }
  probe.remove()
  return safe
}

const read = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  safe: readSafeArea(),
  touch: window.matchMedia?.('(pointer: coarse)').matches ?? false,
})

// 화면 크기, 방향, 터치 여부가 바뀔 때마다 update를 부른다. 돌려주는 함수를 부르면 그만 본다
export function watchViewport(update, win = window) {
  const coarse = win.matchMedia?.('(pointer: coarse)')
  win.addEventListener('resize', update)
  win.addEventListener('orientationchange', update)
  coarse?.addEventListener?.('change', update)
  return () => {
    win.removeEventListener('resize', update)
    win.removeEventListener('orientationchange', update)
    coarse?.removeEventListener?.('change', update)
  }
}

// 지금 한 번 재고, 조금 뒤에 몇 번 더 잰다.
// 휴대폰을 돌린 순간에는 옛 크기를 알려 주는 기기가 있어서, 한 번만 재면 화면이 옛 방향으로 남는다.
export function recheck(update, delays = [100, 300, 700]) {
  let timers = []
  const stop = () => timers.forEach(clearTimeout)
  const run = () => {
    stop()
    update()
    timers = delays.map((ms) => setTimeout(update, ms))
  }
  return { run, stop }
}

// 달라진 것이 있을 때만 새 값으로 바꾼다 (쓸데없이 다시 그리지 않게)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export function useViewport() {
  const [viewport, setViewport] = useState(read)
  useEffect(() => {
    const { run, stop } = recheck(() =>
      setViewport((old) => {
        const now = read()
        return same(old, now) ? old : now
      }),
    )
    run()
    const unwatch = watchViewport(run)
    return () => {
      unwatch()
      stop()
    }
  }, [])
  return viewport
}
