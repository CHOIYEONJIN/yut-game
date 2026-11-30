// 지금 화면의 크기, 노치(피해야 하는 가장자리), 손가락으로 쓰는 기기인지를 알려 주는 훅
import { useEffect, useState } from 'react'

// 세로로 든 휴대폰·태블릿이면 회전 안내를 띄운다. PC의 좁고 긴 창에는 띄우지 않는다
export function needsRotate({ width, height, touch }) {
  return touch && height > width
}

// 노치 폭은 CSS(env)로만 알 수 있어서, 보이지 않는 요소에 여백으로 넣고 그 값을 읽는다
function readSafeArea() {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const px = (value) => Math.ceil(parseFloat(value) || 0)
  const safe = {
    top: px(style.paddingTop),
    right: px(style.paddingRight),
    bottom: px(style.paddingBottom),
    left: px(style.paddingLeft),
  }
  probe.remove()
  return safe
}

const read = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  safe: readSafeArea(),
  touch: window.matchMedia?.('(pointer: coarse)').matches ?? false,
})

export function useViewport() {
  const [viewport, setViewport] = useState(read)
  useEffect(() => {
    const update = () => setViewport(read())
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
    }
  }, [])
  return viewport
}
