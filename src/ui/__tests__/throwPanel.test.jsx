// 오른쪽 조작부(ThrowPanel.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ThrowPanel from '../ThrowPanel.jsx'
import YutSticks from '../YutSticks.jsx'

const sticksProps = { sticks: null, rolling: false, rollKey: 0, resultLabel: null }
const draw = (props) =>
  renderToStaticMarkup(
    <ThrowPanel title="내 차례" seconds={24} pool={[]} stage="throw" sticksProps={sticksProps} matSize={166} buttonHeight={64} waitingText="민수의 차례를 기다리는 중…" {...props} />,
  )
const count = (html, re) => (html.match(re) ?? []).length

test.each([
  ['throw', '윷 던지기', 1],
  ['pick', '반짝이는 말을 누르세요', 0],
  ['target', '갈 곳을 누르세요. 판 밖을 누르면 취소돼요', 0],
  ['wait', '민수의 차례를 기다리는 중…', 0],
])('%s일 때 버튼 자리에는 "%s"', (stage, text, buttons) => {
  const html = draw({ stage })
  expect(html).toContain(text)
  expect(count(html, /<button/g)).toBe(buttons)
})

test.each(['throw', 'pick', 'target', 'wait'])('%s: 게이지 자리는 늘 있다', (stage) => {
  expect(count(draw({ stage }), /gauge-space/g)).toBe(1)
})

test('모인 결과가 많으면(4개 이상) 작게 해서 한 줄에 넣는다', () => {
  const many = draw({ pool: ['yut', 'mo', 'yut', 'mo', 'gae'] })
  expect(count(many, /class="chip/g)).toBe(5)
  expect(many).toMatch(/class="pool-line many"/)
  expect(draw({ pool: ['do'] })).not.toContain('many')
})

test('안내 문구와 자동 진행 표시는 나무판 위에 겹친다', () => {
  const html = draw({ message: '낙!', auto: true })
  const plate = html.slice(html.indexOf('class="plate"'), html.indexOf('gauge-space'))
  expect(plate).toContain('낙!')
  expect(plate).toContain('자동 진행 중')
})

test('남은 시간이 10초 이하면 강조한다', () => {
  expect(draw({ seconds: 10 })).toContain('time-left urgent')
  expect(draw({ seconds: 11 })).not.toContain('urgent')
})

test('낙으로 나간 가락은 나무판 밖에 놓인다', () => {
  const sticks = { faces: [true, true, false, false], out: [false, false, false, true] }
  const html = renderToStaticMarkup(<YutSticks sticks={sticks} rolling={false} rollKey={1} size={166} resultLabel="낙" />)
  expect(html).toContain('translate(184 60) rotate(10')
})

test('게이지 막대는 던질 수 있을 때만 버튼 바로 위에 보인다', () => {
  const html = draw({ stage: 'throw' })
  expect(html.match(/class="gauge"/g)).toHaveLength(1)
  expect(html.indexOf('class="gauge"')).toBeLessThan(html.indexOf('윷 던지기'))
  for (const stage of ['pick', 'target', 'wait']) expect(draw({ stage })).not.toContain('class="gauge"')
})

test('누르지 않았을 때 게이지는 비어 있다', () => {
  expect(draw({ stage: 'throw' })).toContain('class="gauge-fill"')
})
