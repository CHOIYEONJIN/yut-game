// 서버와 화면 연결(hub.js) 검사: 진짜 서버를 빈 포트에 띄우고, 진짜 소켓으로 접속해 본다.
import { test, expect, beforeEach, afterEach } from 'vitest'
import { io as connect } from 'socket.io-client'
import { createServer } from '../index.js'
import { createMemoryStore } from '../store.js'

const FAST = { countdownMs: 50, turnMs: 200, botDelayMs: 10, rollMs: 10, stepMs: 0, moveEndMs: 0, overPauseMs: 0 }
let server
const sockets = []

async function startServer(timing = FAST, store) {
  server = await createServer({ port: 0, timing, store })
}
beforeEach(() => startServer())
afterEach(async () => {
  sockets.splice(0).forEach((s) => s.disconnect())
  await server.close()
})

// 소켓을 열고 hello를 보낸다. 받은 메시지는 모두 기록해 두고 waitFor로 꺼내 본다.
function connectAs(playerId, name = playerId, resume = false, token) {
  const socket = connect(`http://localhost:${server.port}`, { forceNew: true, transports: ['websocket'] })
  socket.log = []
  socket.waiters = []
  socket.onAny((event, data) => {
    const entry = { event, data, used: false }
    socket.log.push(entry)
    for (const w of socket.waiters) {
      if (!entry.used && w.event === event && w.pred(data)) {
        entry.used = true
        socket.waiters = socket.waiters.filter((x) => x !== w)
        w.resolve(data)
      }
    }
  })
  socket.on('connect', () => socket.emit('hello', { playerId, name, resume, token }))
  sockets.push(socket)
  return socket
}

// 아직 꺼내지 않은 메시지 중 조건에 맞는 첫 메시지를 기다린다
function waitFor(socket, event, pred = () => true, ms = 3000) {
  const found = socket.log.find((e) => !e.used && e.event === event && pred(e.data))
  if (found) {
    found.used = true
    return Promise.resolve(found.data)
  }
  return new Promise((resolve, reject) => {
    const w = { event, pred, resolve }
    socket.waiters.push(w)
    setTimeout(() => reject(new Error(`${event} 메시지가 오지 않았습니다`)), ms)
  })
}
const place = (p) => (d) => d.place === p
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// 두 사람이 친선대전 방에서 만나 게임을 시작한다
async function friendlyGame() {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('room:create')
  const { code } = await waitFor(a, 'room')
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('room:join', { code })
  await waitFor(a, 'room', (v) => v.players.length === 2)
  a.emit('room:start')
  await waitFor(a, 'where', place('game'))
  await waitFor(b, 'where', place('game'))
  return { a, b }
}

test('혼자 빠른대전 → 컴퓨터와 바로 하기 → game을 받고, mySeat이 내 자리를 가리킨다', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('queue:join')
  await waitFor(a, 'where', place('queue'))
  expect(await waitFor(a, 'queue')).toEqual({ players: ['a'], msLeft: null, size: 4, records: [{ guest: true }] })
  a.emit('queue:bots')
  await waitFor(a, 'where', place('game'))
  const game = await waitFor(a, 'game')
  // 차례 순서는 무작위라 내 자리가 몇 번째인지는 매번 다르다
  expect(game.seats[game.mySeat]).toMatchObject({ name: 'a', kind: 'human' })
  expect(game.seats.filter((s) => s.kind === 'bot').length).toBe(3)
})

test('두 사람이 친선대전 방에서 만나 시작하고, 한 사람의 던지기가 두 화면 모두에 보인다', async () => {
  const { a, b } = await friendlyGame()
  const gameA = await waitFor(a, 'game')
  const gameB = await waitFor(b, 'game')
  expect([gameA.mySeat, gameB.mySeat].sort()).toEqual([0, 1])
  // 차례 순서는 무작위: 지금 차례인 사람이 던진다
  const first = gameA.mySeat === gameA.state.current ? a : b
  first.emit('game:action', { action: { type: 'throw' } })
  await waitFor(a, 'game', (g) => g.throwSeq === 1)
  await waitFor(b, 'game', (g) => g.throwSeq === 1)
})

test('방 모습에는 받는 사람의 순서(myIndex)가 들어 있다 (0이면 방장)', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('room:create')
  const { code, myIndex } = await waitFor(a, 'room')
  expect(myIndex).toBe(0)
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('room:join', { code })
  expect((await waitFor(b, 'room')).myIndex).toBe(1)
})

test('이상한 메시지를 보내도 서버가 꺼지지 않는다', async () => {
  const bad = connect(`http://localhost:${server.port}`, { forceNew: true, transports: ['websocket'] })
  sockets.push(bad)
  await new Promise((r) => bad.on('connect', r))
  bad.emit('hello', null)
  bad.emit('hello', { playerId: 'x', name: 'x' })
  bad.emit('room:join', { code: { toString: 1, valueOf: 1 } })
  bad.emit('room:join', null)
  bad.emit('game:action', null)
  await sleep(100)
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
})

test('없는 초대코드로 들어가면 room:error NOT_FOUND', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('room:join', { code: 'ZZZZ' })
  expect(await waitFor(a, 'room:error')).toEqual({ error: 'NOT_FOUND' })
})

test('같은 playerId로 새 창이 접속하면 이전 창은 replaced를 받고, 줄에서는 빠지지 않는다', async () => {
  const a1 = connectAs('a')
  await waitFor(a1, 'where', place('entrance'))
  a1.emit('queue:join')
  await waitFor(a1, 'queue')
  const a2 = connectAs('a')
  await waitFor(a1, 'replaced')
  await waitFor(a2, 'where', place('queue'))
  expect(await waitFor(a2, 'queue')).toEqual({ players: ['a'], msLeft: null, size: 4, records: [{ guest: true }] })
  await sleep(50) // 이전 창이 끊긴 뒤에도
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('queue:join')
  expect((await waitFor(b, 'queue')).players).toEqual(['a', 'b'])
})

test('게임 중 창을 닫았다 resume:false로 다시 오면 resume:offer, game:resume이면 game을 받는다', async () => {
  const { a } = await friendlyGame()
  const { mySeat } = await waitFor(a, 'game')
  a.disconnect()
  await sleep(50)
  const a2 = connectAs('a')
  await waitFor(a2, 'resume:offer')
  a2.emit('game:resume')
  await waitFor(a2, 'where', place('game'))
  expect((await waitFor(a2, 'game')).mySeat).toBe(mySeat) // 원래 자리로 돌아온다
})

test('게임 나가기 뒤 다시 접속하면 resume:offer 없이 입구이고, 바로 빠른대전에 들어갈 수 있다', async () => {
  const { a } = await friendlyGame()
  a.emit('game:leave')
  await waitFor(a, 'where', place('entrance'))
  a.disconnect()
  const a2 = connectAs('a')
  await waitFor(a2, 'where', place('entrance'))
  await sleep(50)
  expect(a2.log.some((e) => e.event === 'resume:offer')).toBe(false)
  a2.emit('queue:join')
  await waitFor(a2, 'where', place('queue'))
})

test('두 사람이 아무것도 안 해도 시간 초과로 컴퓨터가 끝까지 두고, 둘 다 game:over를 받은 뒤 다시 빠른대전에 들어갈 수 있다', async () => {
  // 이 테스트만 timing { turnMs: 2, botDelayMs: 1, rollMs: 1 }
  await server.close()
  await startServer({ countdownMs: 50, turnMs: 2, botDelayMs: 1, rollMs: 1, stepMs: 0, moveEndMs: 0, overPauseMs: 0 })
  const { a, b } = await friendlyGame()
  const overA = await waitFor(a, 'game:over', () => true, 25000)
  const overB = await waitFor(b, 'game:over', () => true, 25000)
  expect(overA.winner).toEqual(overB.winner)
  expect(['a', 'b']).toContain(overA.winner.name)
  await waitFor(a, 'where', place('entrance'))
  a.emit('queue:join')
  await waitFor(a, 'where', place('queue'))
}, 30000)

// ---------- 3단계: 로그인과 승률 ----------
// 로그인 표 ta → 계정 ua, tb → 계정 ub 인 메모리 저장소로 서버를 다시 켠다
async function startWithLogin(timing = FAST) {
  await server.close()
  const store = createMemoryStore({ tokens: { ta: 'ua', tb: 'ub' } })
  await startServer(timing, store)
  return store
}

test('로그인 표로 인사하면 me { loggedIn: true, nickname: null }, profile:name 뒤 닉네임이 바뀐다', async () => {
  await startWithLogin()
  const a = connectAs('browser-a', '아무거나', false, 'ta')
  expect(await waitFor(a, 'me')).toEqual({ loggedIn: true, nickname: null, authEnabled: true })
  a.emit('profile:name', { name: '  연진  ' })
  expect(await waitFor(a, 'me')).toEqual({ loggedIn: true, nickname: '연진', authEnabled: true })
  a.emit('queue:join')
  expect((await waitFor(a, 'queue')).players).toEqual(['연진'])
})

test('가짜 표로 인사하면 손님: me { loggedIn: false }, 줄의 records에 { guest: true }', async () => {
  await startWithLogin()
  const g = connectAs('guest-1', '손님1', false, 'fake')
  expect(await waitFor(g, 'me')).toEqual({ loggedIn: false, nickname: null, authEnabled: true })
  await waitFor(g, 'where', place('entrance'))
  g.emit('queue:join')
  const view = await waitFor(g, 'queue')
  expect(view.players).toEqual(['손님1'])
  expect(view.records).toEqual([{ guest: true }])
})

test('설정이 없는 서버(빈 저장소)는 me { authEnabled: false }', async () => {
  const g = connectAs('guest-2')
  expect(await waitFor(g, 'me')).toEqual({ loggedIn: false, nickname: null, authEnabled: false })
})

test('손님이 user:로 시작하는 이름표를 보내면 받아들이지 않는다', async () => {
  const g = connectAs('user:ua')
  await sleep(100)
  expect(g.log.some((e) => e.event === 'where')).toBe(false)
})

test('같은 계정으로 다른 브라우저 두 곳에서 인사하면 이전 창은 replaced', async () => {
  await startWithLogin()
  const a1 = connectAs('browser-1', 'x', false, 'ta')
  await waitFor(a1, 'where', place('entrance'))
  const a2 = connectAs('browser-2', 'x', false, 'ta')
  await waitFor(a1, 'replaced')
  await waitFor(a2, 'where', place('entrance'))
})

// 로그인한 두 사람이 친선대전 방에서 만나 게임을 시작한다
async function loggedInFriendlyGame() {
  const a = connectAs('browser-a', '', false, 'ta')
  await waitFor(a, 'me')
  a.emit('profile:name', { name: '에이' })
  await waitFor(a, 'me', (m) => m.nickname === '에이')
  const b = connectAs('browser-b', '', false, 'tb')
  await waitFor(b, 'me')
  b.emit('profile:name', { name: '비' })
  await waitFor(b, 'me', (m) => m.nickname === '비')
  a.emit('room:create')
  const { code } = await waitFor(a, 'room')
  b.emit('room:join', { code })
  const full = await waitFor(a, 'room', (v) => v.players.length === 2)
  expect(full.records).toEqual([
    { wins: 0, losses: 0 },
    { wins: 0, losses: 0 },
  ])
  a.emit('room:start')
  await waitFor(a, 'where', place('game'))
  await waitFor(b, 'where', place('game'))
  return { a, b }
}

test('로그인한 두 사람이 한 판을 끝내면 결과가 저장되고, 다시 만든 방의 records에 1승/1패가 실려 온다', async () => {
  const store = await startWithLogin({ countdownMs: 50, turnMs: 2, botDelayMs: 1, rollMs: 1, stepMs: 0, moveEndMs: 0, overPauseMs: 0 })
  const { a, b } = await loggedInFriendlyGame()
  const over = await waitFor(a, 'game:over', () => true, 25000)
  await waitFor(b, 'game:over', () => true, 25000)
  expect(store.results.map((r) => r.userId).sort()).toEqual(['ua', 'ub'])
  const winnerId = over.winner.name === '에이' ? 'ua' : 'ub'
  await waitFor(a, 'where', place('entrance'))
  await waitFor(b, 'where', place('entrance'))
  a.emit('room:create')
  const { code } = await waitFor(a, 'room')
  b.emit('room:join', { code })
  const view = await waitFor(a, 'room', (v) => v.players.length === 2)
  const expected = (id) => (id === winnerId ? { wins: 1, losses: 0 } : { wins: 0, losses: 1 })
  expect(view.records).toEqual([expected('ua'), expected('ub')])
}, 30000)

test('저장소가 결과 저장에 실패해도 두 사람 모두 game:over를 받는다', async () => {
  const store = await startWithLogin({ countdownMs: 50, turnMs: 2, botDelayMs: 1, rollMs: 1, stepMs: 0, moveEndMs: 0, overPauseMs: 0 })
  store.addResults = async () => {
    throw new Error('네트워크 오류')
  }
  const { a, b } = await loggedInFriendlyGame()
  await waitFor(a, 'game:over', () => true, 25000)
  await waitFor(b, 'game:over', () => true, 25000)
  await waitFor(a, 'where', place('entrance'))
}, 30000)

test('인사(hello) 처리가 끝나기 전에 보낸 메시지는 무시한다 (기록을 읽는 동안에도)', async () => {
  const store = await startWithLogin()
  const slowGet = store.getRecords
  store.getRecords = async (ids) => {
    await sleep(150) // 기록 읽기가 느린 상황
    return slowGet(ids)
  }
  const a = connect(`http://localhost:${server.port}`, { forceNew: true, transports: ['websocket'] })
  sockets.push(a)
  const seen = []
  a.onAny((event, data) => seen.push([event, data]))
  await new Promise((r) => a.on('connect', r))
  a.emit('hello', { playerId: 'browser-a', name: 'x', token: 'ta' })
  await sleep(60) // 아직 기록을 읽는 중
  a.emit('queue:join')
  await sleep(300)
  expect(seen.some(([e, d]) => e === 'where' && d.place === 'queue')).toBe(false)
})

// ---------- 인원 고르기와 방장의 컴퓨터 넣기 ----------
test('빠른대전 2인전: 두 사람이 2인전을 고르면 바로 둘이서만 시작한다', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('queue:join', { size: 2 })
  expect((await waitFor(a, 'queue')).size).toBe(2)
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('queue:join', { size: 2 })
  const game = await waitFor(a, 'game')
  expect(game.seats.map((s) => s.kind)).toEqual(['human', 'human'])
})

test('2인전과 4인전을 고른 사람은 서로 만나지 않는다', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('queue:join', { size: 2 })
  await waitFor(a, 'queue')
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('queue:join', { size: 4 })
  expect((await waitFor(b, 'queue')).players).toEqual(['b'])
})

test('친선대전: 방장이 컴퓨터를 넣으면 방에 보이고, 혼자서도 컴퓨터와 2인전을 시작할 수 있다', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('room:create')
  await waitFor(a, 'room')
  a.emit('room:bot', { add: true })
  expect((await waitFor(a, 'room', (v) => v.bots === 1)).bots).toBe(1)
  a.emit('room:start')
  const game = await waitFor(a, 'game')
  expect(game.seats.map((s) => s.kind)).toEqual(expect.arrayContaining(['human', 'bot']))
  expect(game.seats.length).toBe(2)
})

test('친선대전: 방장이 아닌 사람은 컴퓨터를 넣을 수 없다', async () => {
  const a = connectAs('a')
  await waitFor(a, 'where', place('entrance'))
  a.emit('room:create')
  const { code } = await waitFor(a, 'room')
  const b = connectAs('b')
  await waitFor(b, 'where', place('entrance'))
  b.emit('room:join', { code })
  await waitFor(b, 'room')
  b.emit('room:bot', { add: true })
  await sleep(100)
  expect(a.log.some((e) => e.event === 'room' && e.data.bots > 0)).toBe(false)
})
