// 윷 던지기 연습 화면 (개발용): 주소 뒤에 ?yut-test 를 붙이면 열린다
// 게임 없이 윷 던지는 움직임만 계속 다시 볼 수 있다. 결과는 이 화면에서 무작위로 정한다.
import { useRef, useState } from 'react'
import { throwSticks, RESULT_LABELS } from '../rules/yut.js'
import { useUpright } from './Stage.jsx'
import YutSticks from './YutSticks.jsx'

const ROLL_MS = 1400 // 게임 화면(GameScreen.jsx)과 같은 시간
const WOBBLE_MS = 500

export default function YutTestScreen() {
  useUpright()
  const [sticks, setSticks] = useState(null)
  const [result, setResult] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [rollKey, setRollKey] = useState(0)
  const [wobbleIndex, setWobbleIndex] = useState(null)
  const [slow, setSlow] = useState(1) // 1이면 보통 속도, 3이면 세 배 느리게
  const timerRef = useRef(null)

  // wobble: true면 멍석 위 가락 하나에 오뚜기 장면을 꼭 넣는다 (등이면 넘어가고, 배면 버티다 돌아온다)
  const play = (wobble) => {
    clearTimeout(timerRef.current)
    const thrown = throwSticks()
    const candidates = thrown.out.map((_, i) => i).filter((i) => !thrown.out[i])
    const w = wobble ? candidates[Math.floor(Math.random() * candidates.length)] : null
    setSticks(thrown)
    setResult(thrown.result)
    setWobbleIndex(w)
    setRolling(true)
    setRollKey((k) => k + 1)
    const ms = (ROLL_MS + (w === null ? 0 : WOBBLE_MS)) * slow
    timerRef.current = setTimeout(() => setRolling(false), ms)
  }

  return (
    <div className="yut-test">
      <h1>윷 던지기 연습</h1>
      <p className="hint">게임 없이 던지는 움직임만 볼 수 있는 화면이에요. 결과는 무작위예요.</p>
      <div className="panel">
        <YutSticks
          sticks={sticks}
          rolling={rolling}
          rollKey={rollKey}
          resultLabel={result ? RESULT_LABELS[result] : null}
          rollMs={ROLL_MS * slow}
          wobbleIndex={wobbleIndex}
          wobbleMs={WOBBLE_MS * slow}
        />
        <div className="button-row">
          <button type="button" className="primary" onClick={() => play(false)}>
            던지기
          </button>
          <button type="button" className="chip" onClick={() => play(true)}>
            오뚜기 장면 보기
          </button>
          <button type="button" className={slow === 1 ? 'chip' : 'chip active'} onClick={() => setSlow(slow === 1 ? 3 : 1)}>
            {slow === 1 ? '느리게 보기' : '보통 속도로'}
          </button>
        </div>
      </div>
    </div>
  )
}
