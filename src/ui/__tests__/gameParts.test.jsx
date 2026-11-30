// 출발 대기(HomeDock), 완주 자리(FinishSpot), 플레이어 바(PlayerBar) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import HomeDock from '../HomeDock.jsx'
import FinishSpot from '../FinishSpot.jsx'
import { EXIT_POINT } from '../boardLayout.js'
import PlayerBar from '../PlayerBar.jsx'
import { createGame } from '../../rules/game.js'
import { setPiece } from '../../rules/__tests__/helpers.js'

const count = (html, re) => (html.match(re) ?? []).length
const seatsOf = (n, status = 'playing') => Array.from({ length: n }, () => ({ kind: 'human', status }))

test('출발 대기는 차례인 사람의 출발 전 말만 보여 준다', () => {
  const s = { ...setPiece(createGame(['가', '나']), 4, 'board', 3, [0, 3]), current: 1 }
  const html = draw(<HomeDock state={s} size={92} />)
  expect(count(html, /piece-icon/g)).toBe(3)
  expect(html).toContain('>출발 대기<')
})

test('꺼낼 수 있으면 상자 전체가 버튼 하나, 아니면 눌리지 않는다', () => {
  const s = createGame(['가', '나'])
  const on = draw(<HomeDock state={s} clickablePieceIds={[0]} size={92} />)
  expect(count(on, /<button/g)).toBe(1)
  expect(on).not.toContain('disabled')
  expect(draw(<HomeDock state={s} size={92} />)).toContain('disabled')
})

test('판 위의 말만 고를 수 있을 때는 출발 대기가 눌리지 않는다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 1, [0, 1])
  expect(draw(<HomeDock state={s} clickablePieceIds={[0]} size={92} />)).toContain('disabled')
})

test('대기 상자를 누르면 대표 말의 id를 알려 준다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 1, [0, 1])
  let got = null
  const el = HomeDock({ state: s, clickablePieceIds: [0, 1], size: 92, onPieceClick: (id) => (got = id) })
  el.props.onClick()
  expect(got).toBe(1)
})

test('출발 전 말이 없으면 빈 자리만 있다', () => {
  let s = createGame(['가', '나'])
  for (const id of [0, 1, 2, 3]) s = setPiece(s, id, 'board', id + 1, [0, id + 1])
  const html = draw(<HomeDock state={s} clickablePieceIds={[0]} size={92} />)
  expect(count(html, /piece-icon/g)).toBe(0)
  expect(html).toContain('disabled')
})

test('완주 자리는 완주 후보가 있을 때만 보인다', () => {
  expect(draw(<FinishSpot />)).toBe('')
  const html = draw(<FinishSpot target={{ key: '1', finishes: true, resultLabel: '도', label: '도: 완주' }} />)
  expect(html).toContain('완주')
  expect(html).toContain('>도<')
  expect(html).toContain('aria-label="도: 완주"')
})

test.each([2, 3, 4])('플레이어 바: %i명이면 %i칸, 차례인 칸만 강조', (n) => {
  const html = draw(<PlayerBar state={{ ...createGame(['가', '나', '다', '라'].slice(0, n)), current: 1 }} seats={seatsOf(n)} mySeat={0} />)
  expect(count(html, /class="pl(?: cur)?"/g)).toBe(n)
  expect(count(html, /class="pl cur"/g)).toBe(1)
})

test('플레이어 바: 완주 수, 완주 대기, 자동 진행, 나감', () => {
  let s = createGame(['가', '나'])
  s = setPiece(setPiece(setPiece(s, 0, 'done'), 1, 'done'), 2, 'waiting', 0, [0, 19, 0])
  const html = draw(<PlayerBar state={s} seats={[{ kind: 'human', status: 'away' }, { kind: 'human', status: 'left' }]} mySeat={1} />)
  expect(html).toContain('완주 2/4')
  expect(html).toContain('대기 1')
  expect(html).toContain('자동')
  expect(html).toContain('나감')
})

test('플레이어 바: 컴퓨터와 나', () => {
  const html = draw(<PlayerBar state={createGame(['가', '컴퓨터1'])} seats={[{ kind: 'human', status: 'playing' }, { kind: 'bot', status: 'bot' }]} mySeat={0} />)
  expect(html).toContain('🤖')
  expect(html).toContain('(나)')
})

test('플레이어 바: 10글자 이름이 모두 자동이어도 완주 수는 따로 남는다', () => {
  const s = createGame(['가나다라마바사아자차', '가나다라마바사아자차', '가나다라마바사아자차', '가나다라마바사아자차'])
  const html = draw(<PlayerBar state={s} seats={seatsOf(4, 'away')} mySeat={0} />)
  expect(count(html, /class="nm"/g)).toBe(4)
  expect(count(html, /class="dn"[^>]*>완주 0\/4</g)).toBe(4)
})

test('플레이어 바: 이름 묶음과 상태 묶음이 나뉘어 있다 (작은 휴대폰에서 두 줄로 쌓기 위해)', () => {
  const s = setPiece(createGame(['가나다라마바사아자차', '나']), 0, 'waiting', 0, [0, 19, 0])
  const html = draw(<PlayerBar state={s} seats={seatsOf(2, 'away')} mySeat={0} />)
  expect(html).toMatch(/class="pl-who">.*?가나다라마바사아자차.*?\(나\)<\/span><\/span><span class="pl-meta">.*?자동.*?대기 1.*?완주 0\/4/)
})

test('출발 대기: 꺼낼 수 있으면 말 하나에만 아우라, 고르면 켜진 아우라 하나, 아니면 없음', () => {
  const s = createGame(['가', '나'])
  expect(count(draw(<HomeDock state={s} clickablePieceIds={[0]} size={92} />), /class="dock-aura"/g)).toBe(1)
  const on = draw(<HomeDock state={s} selectedPieceId={0} size={92} />)
  expect(count(on, /class="dock-aura on"/g)).toBe(1)
  expect(count(on, /class="dock-aura"/g)).toBe(0)
  expect(draw(<HomeDock state={s} size={92} />)).not.toContain('dock-aura')
})

test('출발 대기: 판 위의 말을 골랐을 때는 아우라가 없다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 3, [0, 3])
  expect(draw(<HomeDock state={s} selectedPieceId={0} size={92} />)).not.toContain('dock-aura')
})

test('완주 팻말: 완주할 수 있는 말을 고르기 전에는 아무것도 없고, 고르면 큰 글자와 쓸 결과가 나온다', () => {
  expect(draw(<FinishSpot width={92} height={110} />)).toBe('')
  const html = draw(<FinishSpot target={{ key: '1', resultLabel: '윷', label: '윷: 완주' }} width={92} height={110} />)
  expect(html).toContain('완주!')
  expect(html).toContain('>윷<')
  expect(html).toContain('class="finish-spot"')
})

test('완주 팻말을 누르면 그 이동의 key를 알려 준다', () => {
  let got = null
  FinishSpot({ target: { key: '3', resultLabel: '도', label: '도: 완주' }, width: 92, height: 110, onClick: (k) => (got = k) }).props.onClick()
  expect(got).toBe('3')
})

test('완주한 말은 윷판 밖, 완주 팻말 쪽으로 나간다', () => {
  expect(EXIT_POINT.x).toBeGreaterThan(650)
  expect(EXIT_POINT.y).toBeGreaterThan(480)
  expect(EXIT_POINT.y).toBeLessThan(600)
})
