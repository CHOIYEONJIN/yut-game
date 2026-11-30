// 모든 화면을 감싸는 무대: 휴대폰을 세로로 들어도 무조건 가로로 보여 준다
import { createContext, useContext, useLayoutEffect, useState } from 'react'
import { orient, stageStyle, useViewport } from './useViewport.js'

// 무대 밖(자동 검사)에서는 보통 휴대폰 가로 크기로 본다
const StageContext = createContext({
  viewport: { width: 844, height: 390, safe: { left: 0, right: 0, top: 0, bottom: 0 }, touch: false, rotated: false },
  setUpright: () => {},
})

export default function Stage({ children }) {
  const raw = useViewport()
  const [upright, setUpright] = useState(false)
  const viewport = orient(raw, upright)
  return (
    <StageContext.Provider value={{ viewport, setUpright }}>
      {/* 무대가 화면보다 커지면 휴대폰 브라우저가 스스로 축소해서 크기를 잘못 알려 준다. 그래서 화면 크기의 상자에 가둔다 */}
      <div className="stage-root">
        <div className="stage" style={stageStyle(viewport)}>
          {children}
        </div>
      </div>
    </StageContext.Provider>
  )
}

// 무대의 크기와 노치 (돌려 그릴 때는 이미 가로로 바뀐 값)
export const useStage = () => useContext(StageContext).viewport

// 이 화면이 보이는 동안 폰 방향을 그대로 쓴다 (폰 키보드가 옆으로 눕지 않게)
export function useUpright() {
  const { setUpright } = useContext(StageContext)
  useLayoutEffect(() => {
    setUpright(true)
    return () => setUpright(false)
  }, [setUpright])
}
