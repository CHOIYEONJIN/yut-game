// 로비(EntranceScreen)와 방 화면(RoomScreen) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import EntranceScreen from '../EntranceScreen.jsx'
import RoomScreen from '../RoomScreen.jsx'

const buttons = (html) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) => m[1])
const view = (extra) => ({ code: '4F7K', players: ['연진', '민수'], hostIndex: 0, myIndex: 0, bots: 0, records: [], isPublic: true, ...extra })

test('로비에는 버튼이 세 개다', () => {
  expect(buttons(draw(<EntranceScreen name="연진" />))).toEqual(['방 만들기', '빠른 대전', '초대코드로 입장'])
})

test('방 만들기에서는 공개/비공개만 고르고 인원은 고르지 않는다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="create" />)
  expect(buttons(html)).toEqual(['공개방', '비공개방', '뒤로'])
  expect(html).not.toMatch(/[234]인/)
})

test('초대코드로 입장: 코드를 넣는 칸과 입장 버튼, 틀리면 이유를 알려 준다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="code" error="NOT_FOUND" />)
  expect(html).toContain('aria-label="초대코드"')
  expect(buttons(html)).toEqual(['입장', '뒤로'])
  expect(html).toContain('없는 초대코드예요')
})

test('방 화면: 공개방과 비공개방 모두 초대코드와 들어오는 방법을 알려 준다', () => {
  const open = draw(<RoomScreen view={view()} />)
  expect(open).toContain('>공개방<')
  expect(open).toContain('4F7K')
  expect(open).toContain('빠른 대전')
  const secret = draw(<RoomScreen view={view({ isPublic: false })} />)
  expect(secret).toContain('>비공개방<')
  expect(secret).toContain('4F7K')
  expect(secret).not.toContain('빠른 대전')
})

test('방 화면: 방장만 컴퓨터를 넣고 빼고 시작한다', () => {
  expect(buttons(draw(<RoomScreen view={view({ bots: 1 })} />))).toEqual(['빼기', '컴퓨터 넣기', '시작', '나가기'])
  expect(buttons(draw(<RoomScreen view={view({ bots: 1, myIndex: 1 })} />))).toEqual(['나가기'])
})

test('방 화면: 혼자면 시작할 수 없고, 컴퓨터를 하나 넣으면 시작할 수 있다', () => {
  const alone = view({ players: ['연진'] })
  expect(draw(<RoomScreen view={alone} />)).toMatch(/<button[^>]*disabled=""[^>]*>시작</)
  expect(draw(<RoomScreen view={{ ...alone, bots: 1 }} />)).not.toMatch(/<button[^>]*disabled=""[^>]*>시작</)
})
