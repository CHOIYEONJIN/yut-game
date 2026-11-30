// 로비, 초대코드, 대기실, 닉네임, 결과 화면 자동 검사
import { test, expect, vi } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import EntranceScreen from '../EntranceScreen.jsx'
import RoomScreen from '../RoomScreen.jsx'
import NameScreen from '../NameScreen.jsx'
import ResultScreen from '../ResultScreen.jsx'
import NoticeScreen from '../NoticeScreen.jsx'
import { fitScreen, lobbyLayout, codeLayout, roomLayout } from '../lobbyLayout.js'
import { pressCode, CODE_KEYS } from '../codePad.js'
import { plankPixels } from '../plankArt.js'
import { CODE_LETTERS } from '../../../server/rooms.js'

const labels = (html) => [...html.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map((m) => m[1])
const view = (extra) => ({ code: '4F7K', players: ['연진', '민수'], hostIndex: 0, myIndex: 0, bots: 0, records: [{ wins: 8, losses: 5 }, { guest: true }], isPublic: true, ...extra })

// ---------- 자리 ----------
const VIEWS = [
  [844, 390, { left: 44, right: 44, top: 0, bottom: 0 }],
  [844, 340, { left: 47, right: 34, top: 0, bottom: 21 }],
  [667, 331, undefined],
  [740, 360, undefined],
  [568, 320, undefined],
  [1366, 768, undefined],
  [1920, 1080, undefined],
  [800, 900, undefined],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height
test.each(VIEWS)('%i×%i: 세 화면 모두 화면 안에 들어가고 겹치지 않는다', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  for (const layout of [lobbyLayout(f), codeLayout(f), roomLayout(f)]) {
    const boxes = Object.values(layout).flat()
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(f.L)
      expect(b.top).toBeGreaterThanOrEqual(f.T)
      expect(b.left + b.width).toBeLessThanOrEqual(f.R)
      expect(b.top + b.height).toBeLessThanOrEqual(f.B)
    }
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  }
  expect(f.W * f.scale).toBeCloseTo(width)
  expect(f.H * f.scale).toBeCloseTo(height)
})

test.each(VIEWS.filter(([w]) => w >= 667))('%i×%i: 누르는 것은 실제 화면에서 44px 이상', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const lobby = lobbyLayout(f)
  const code = codeLayout(f)
  const room = roomLayout(f)
  for (const b of [...lobby.buttons, code.back, ...code.keys, code.erase, code.enter, room.leave, room.start]) {
    expect(Math.min(b.width, b.height) * f.scale).toBeGreaterThanOrEqual(43.5)
  }
})

// ---------- 로비 ----------
test('로비에는 버튼이 세 개다', () => {
  expect(labels(draw(<EntranceScreen name="연진" />))).toEqual(['빠른 대전', '방 만들기', '초대코드로 입장'])
})

test('방 만들기에서는 공개/비공개만 고르고 인원은 고르지 않는다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="create" />)
  expect(labels(html)).toEqual(['공개방', '비공개방', '뒤로'])
  expect(html).not.toMatch(/[234]인/)
})

test('로그인 버튼은 로그인을 쓸 수 있을 때만, 로그인했으면 로그아웃', () => {
  expect(draw(<EntranceScreen name="가" />)).not.toContain('카카오')
  const guest = draw(<EntranceScreen name="가" onSignIn={() => {}} />)
  expect(guest).toContain('카카오로 로그인')
  expect(guest).toContain('구글로 로그인')
  const mine = draw(<EntranceScreen name="가" loggedIn onSignIn={() => {}} />)
  expect(mine).toContain('로그아웃')
  expect(mine).not.toContain('카카오')
})

// ---------- 초대코드 ----------
test('글자판의 글자는 서버가 초대코드에 쓰는 글자와 같다', () => expect(CODE_KEYS.join('')).toBe(CODE_LETTERS))

test('글자판: 네 글자까지, 지우기, 소문자, 쓰지 않는 글자', () => {
  expect(pressCode('AB', 'C')).toBe('ABC')
  expect(pressCode('ABCD', 'E')).toBe('ABCD')
  expect(pressCode('ABC', 'Backspace')).toBe('AB')
  expect(pressCode('', 'Backspace')).toBe('')
  expect(pressCode('A', 'k')).toBe('AK')
  for (const bad of ['O', '0', 'I', '1', 'Enter', '가', ' ']) expect(pressCode('A', bad)).toBe('A')
})

test('초대코드로 입장: 글자판과 네 칸, 다 넣기 전에는 입장할 수 없고 폰 키보드를 쓰지 않는다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="code" />)
  expect(labels(html)).toEqual(['뒤로', ...CODE_KEYS, '지우기', '입장'])
  expect(html.match(/class="tile"/g)).toHaveLength(4)
  expect(html).toMatch(/<button[^>]*aria-label="입장"[^>]*disabled/)
  expect(html).not.toContain('<input')
})

test('틀린 초대코드면 이유를 알려 준다', () => {
  expect(draw(<EntranceScreen name="연진" startMenu="code" error="NOT_FOUND" />)).toContain('없는 초대코드예요')
})

// ---------- 대기실 ----------
test('대기실: 공개/비공개, 초대코드, 들어오는 방법, 승률', () => {
  const open = draw(<RoomScreen view={view()} />)
  expect(open).toContain('>공개방<')
  expect(open).toContain('aria-label="초대코드 4 F 7 K"')
  expect(open).toContain('빠른 대전')
  expect(open).toContain('승률 62% (8승 5패)')
  expect(open).toContain('손님')
  const secret = draw(<RoomScreen view={view({ isPublic: false })} />)
  expect(secret).toContain('>비공개방<')
  expect(secret).not.toContain('빠른 대전')
})

test('대기실: 방장만 컴퓨터를 넣고 빼고 시작한다', () => {
  expect(labels(draw(<RoomScreen view={view({ bots: 1 })} />))).toEqual(['나가기', '컴퓨터1 빼기', '컴퓨터 넣기', '시작'])
  const guest = draw(<RoomScreen view={view({ bots: 1, myIndex: 1 })} />)
  expect(labels(guest)).toEqual(['나가기'])
  expect(guest).toContain('방장이 시작하기를')
})

test('대기실: 자리는 늘 네 칸이고, 혼자면 시작할 수 없다', () => {
  const alone = draw(<RoomScreen view={view({ players: ['연진'] })} />)
  expect(alone.match(/class="seat /g)).toHaveLength(4)
  expect(alone).toMatch(/<button[^>]*aria-label="시작"[^>]*disabled/)
  expect(draw(<RoomScreen view={view({ players: ['연진'], bots: 1 })} />)).not.toMatch(/<button[^>]*aria-label="시작"[^>]*disabled/)
})

test('대기실: 방 정보를 받기 전에도 오류가 없다', () => expect(draw(<RoomScreen view={null} />)).toContain('방에 들어가는 중'))

// ---------- 그 밖 ----------
test('닉네임 화면: 손님과 로그인한 사람', () => {
  const guest = draw(<NameScreen onSave={() => {}} onSignIn={() => {}} />)
  expect(guest).toContain('maxLength="10"')
  expect(guest).toContain('카카오로 로그인')
  expect(draw(<NameScreen account onSave={() => {}} />)).toContain('게임에서 쓸 닉네임')
})

test('결과 화면: 우승자, 우승자 없이 끝난 판', () => {
  const html = draw(<ResultScreen winner={{ name: '연진', color: '#1e88e5' }} onBack={() => {}} />)
  expect(html).toContain('연진 우승!')
  expect(labels(html)).toEqual(['로비로'])
  expect(draw(<ResultScreen winner={null} onBack={() => {}} />)).toContain('게임이 끝났습니다')
})

test('안내 화면: 글과 버튼들', () => {
  const html = draw(<NoticeScreen text="진행 중인 게임이 있어요" actions={[['이어하기', vi.fn()], ['나가기', vi.fn()]]} />)
  expect(html).toContain('진행 중인 게임이 있어요')
  expect(labels(html)).toEqual(['이어하기', '나가기'])
})

test('나무 팻말 그림: 정한 크기 안에 들어가고, 눈이 있으면 위쪽에 눈이 쌓인다', () => {
  for (const snow of [true, false]) {
    const { w, h, pixels } = plankPixels(330, 92, { tone: 'wood', snow })
    for (const p of pixels) {
      expect(Math.min(p.x, p.y)).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w).toBeLessThanOrEqual(w)
      expect(p.y + p.h).toBeLessThanOrEqual(h)
    }
    expect(pixels.some((p) => p.fill === '#eef4ff')).toBe(snow)
  }
})
