// 서버와 화면(소켓)을 잇는 곳
// 사람마다 "지금 어디에 있는지"(입구/빠른대전 줄/친선대전 방/게임)를 기억하고,
// 화면에서 온 메시지를 빠른대전 줄(matchmaking.js), 친선대전 방(rooms.js), 게임 한 판(match.js)에 전달한다.
import { createQueue } from './matchmaking.js'
import { createRooms } from './rooms.js'
import { createMatch, shuffle } from './match.js'
import { matchResults } from './results.js'
import { createNullStore } from './store.js'

// 닉네임 정리: 앞뒤 공백을 빼고 최대 10글자, 비어 있으면 기본 이름
function cleanName(name) {
  const text = typeof name === 'string' ? name.trim().slice(0, 10) : ''
  return text || '이름없음'
}

// store: 로그인 확인·닉네임·승패 기록을 다루는 저장소 (store.js). 없으면 로그인·기록이 꺼진다
export function createHub(io, timing = {}, store = createNullStore()) {
  const { countdownMs, turnMs, botDelayMs, rollMs, stepMs, moveEndMs, overPauseMs, emptyGraceMs } = timing
  // playerId → { playerId, name, socket, place, matchId, offer, userId, record }
  //   playerId: 손님은 브라우저가 정한 아이디, 로그인한 사람은 'user:<계정 id>'
  //   place: 'entrance' | 'queue' | 'room' | 'game' (게임 화면을 보는 중) | 'away' (끊김)
  //   matchId: 나가지 않은 게임이 있으면 그 번호, offer: "이어하기/나가기"를 묻는 중인지
  //   userId: 로그인한 계정 id (손님은 null)
  //   record: 대기실에 보여 줄 승률 정보. 손님 { guest: true }, 로그인 { wins, losses }, 모르면 null
  const people = new Map()
  const matches = new Map() // matchId → { match, players: [playerId], code }
  let nextMatchId = 1

  const emitTo = (playerId, event, data) => people.get(playerId)?.socket?.emit(event, data)

  function moveTo(person, place) {
    person.place = place
    person.socket?.emit('where', { place })
  }

  // 대기실 모습에 사람마다 승률 정보(records, 사람 순서와 같음)를 붙인다
  const recordsOf = (playerIds) => playerIds.map((id) => people.get(id)?.record ?? null)
  // 빠른대전 줄: 인원마다 하나 (2인전, 3인전, 4인전)
  const QUEUE_SIZES = [2, 3, 4]
  const queueView = (queue) => ({ ...queue.view(), size: queue.size, records: recordsOf(queue.members()) })
  const queues = new Map(
    QUEUE_SIZES.map((size) => {
      const queue = createQueue({
        size,
        countdownMs,
        onUpdate: () => {
          const view = queueView(queue)
          queue.members().forEach((id) => emitTo(id, 'queue', view))
        },
        startMatch: (seats) => beginMatch(seats, null),
      })
      queue.size = size
      return [size, queue]
    }),
  )
  // 이 사람이 서 있는 줄 (없으면 undefined)
  const queueOf = (playerId) => [...queues.values()].find((q) => q.has(playerId))

  const rooms = createRooms({ startMatch: (code, seats) => beginMatch(seats, code) })

  // 방 안의 모두에게 방 모습을 보낸다 (myIndex: 받는 사람이 목록의 몇 번째인지, 0이면 방장)
  function sendRoom(code) {
    const view = rooms.view(code)
    if (!view) return
    const members = rooms.members(code)
    const records = recordsOf(members)
    members.forEach((id, i) => emitTo(id, 'room', { ...view, records, myIndex: i }))
  }

  // 게임을 보는 사람들에게 각자의 자리 번호와 함께 게임 모습을 보낸다
  function sendGame(id) {
    const entry = matches.get(id)
    if (!entry) return
    const view = entry.match.view()
    for (const playerId of entry.players) {
      const person = people.get(playerId)
      if (person?.matchId === id && person.place === 'game') {
        person.socket?.emit('game', { ...view, mySeat: entry.match.seatOf(playerId) })
      }
    }
  }

  function beginMatch(joinOrder, code) {
    const seats = shuffle(joinOrder) // 차례 순서는 들어온 순서가 아니라 무작위
    const id = nextMatchId++
    const players = seats.filter((s) => s.kind === 'human').map((s) => s.playerId)
    // 자리마다 로그인한 계정 id (손님·컴퓨터는 null). 게임이 끝나면 기록에 쓴다
    const userIds = seats.map((s) => (s.kind === 'human' ? people.get(s.playerId)?.userId ?? null : null))
    const entry = { players, code, userIds, match: null }
    matches.set(id, entry)
    entry.match = createMatch({
      seats,
      turnMs,
      botDelayMs,
      rollMs,
      stepMs,
      moveEndMs,
      overPauseMs,
      emptyGraceMs,
      onUpdate: () => sendGame(id),
      onEnd: ({ winner }) => endMatch(id, winner),
    })
    for (const playerId of players) {
      const person = people.get(playerId)
      person.matchId = id
      moveTo(person, 'game')
    }
    entry.match.start()
  }

  // 게임이 끝났다: 아직 그 게임에 있는 사람들에게 결과를 알리고 입구로 보낸다
  function endMatch(id, winner) {
    const entry = matches.get(id)
    if (!entry) return
    const { state } = entry.match.view()
    const result = { winner: winner === null ? null : { name: state.players[winner].name, color: state.players[winner].color } }
    for (const playerId of entry.players) {
      const person = people.get(playerId)
      if (person?.matchId !== id) continue
      person.matchId = null
      person.offer = false
      person.socket?.emit('game:over', result)
      if (person.place !== 'away') moveTo(person, 'entrance')
    }
    if (entry.code) rooms.end(entry.code)
    matches.delete(id)
    saveResults(id, entry, winner)
  }

  // 로그인한 사람들의 승·패를 저장하고, 대기실에 보여 줄 승률을 새로 읽는다.
  // 저장에 실패해도 게임 끝 처리에는 영향이 없다 (오류만 남긴다)
  function saveResults(id, entry, winner) {
    const seats = entry.match.view().seats.map((s, i) => ({ kind: s.kind, status: s.status, userId: entry.userIds[i] }))
    const results = matchResults({ seats, winner })
    if (results.length === 0) return
    store
      .addResults(`${Date.now()}-${id}`, results)
      .then(() => Promise.all(results.map((r) => loadRecord(people.get(`user:${r.userId}`)))))
      .catch((error) => console.error('기록 저장 중 오류:', error))
  }

  // 이 사람의 승률 정보를 저장소에서 읽어 둔다 (손님은 { guest: true })
  async function loadRecord(person) {
    if (!person) return
    if (!person.userId) {
      person.record = { guest: true }
      return
    }
    try {
      const records = await store.getRecords([person.userId])
      person.record = records[person.userId] ?? null
    } catch (error) {
      console.error('기록 읽기 중 오류:', error)
      person.record = null
    }
  }

  // 화면에 "나는 누구인지" 알려 준다
  const sendMe = (person) =>
    person.socket?.emit('me', {
      loggedIn: Boolean(person.userId),
      nickname: person.userId ? person.name || null : null,
      authEnabled: store.enabled,
    })

  // 아무 데도 들어가 있지 않은 사람인지 (빠른대전/친선대전을 새로 시작할 수 있는지)
  const isFree = (person) => person.place === 'entrance' && !person.matchId && !person.offer

  io.on('connection', (socket) => {
    let person = null // 이 소켓의 사람 (hello를 받은 뒤 정해진다)

    let greeting = false // hello를 처리하는 중인지 (로그인 확인을 기다리는 동안 두 번 처리하지 않게)
    let ready = false // hello 처리가 다 끝났는지 (끝나기 전에 온 다른 메시지는 무시한다)

    // 화면에서 온 메시지를 처리하다 오류가 나도 서버 전체가 멈추지 않게 감싼다 (기다리는 처리도 포함)
    const safe = (handler) => (data) => {
      const fail = (error) => console.error('메시지 처리 중 오류:', error)
      try {
        handler(data)?.catch?.(fail)
      } catch (error) {
        fail(error)
      }
    }

    socket.on('hello', safe(async (data) => {
      const { name, resume, token } = data ?? {}
      let { playerId } = data ?? {}
      if (person || greeting || typeof playerId !== 'string' || playerId.length === 0 || playerId.length > 100) return
      // 'user:'로 시작하는 이름표는 로그인한 사람만 쓴다 (손님이 남의 계정인 척하지 못하게)
      if (playerId.startsWith('user:')) return
      greeting = true
      // 로그인 표가 진짜인지 확인한다. 가짜·만료·확인 실패면 손님으로 받는다
      const auth = await store.verifyToken(token).catch(() => null)
      let nickname = null
      if (auth) {
        playerId = `user:${auth.userId}`
        nickname = await store.getNickname(auth.userId).catch(() => null)
      }
      if (socket.disconnected) return // 확인을 기다리는 사이 창을 닫았다
      person = people.get(playerId)
      if (person?.socket) {
        // 같은 사람이 새 창으로 접속: 이전 창은 끊되, "끊김"으로 치지 않는다
        const old = person.socket
        old.data.replaced = true
        old.emit('replaced')
        old.disconnect(true)
      }
      if (!person) {
        person = { playerId, name: '', socket: null, place: 'entrance', matchId: null, offer: false, userId: null, record: null }
        people.set(playerId, person)
      }
      person.socket = socket
      person.userId = auth?.userId ?? null
      // 로그인한 사람은 계정에 저장된 닉네임 (아직 없으면 빈 이름, 화면이 정하게 한다)
      person.name = auth ? nickname ?? '' : cleanName(name)
      await loadRecord(person)
      if (person.socket !== socket) return // 기다리는 사이 다른 창이 이어받았다
      ready = true
      sendMe(person)

      // 나가지 않은 게임이 있으면: 방금까지 하던 중이면 바로 이어서, 아니면 이어할지 묻는다
      const entry = matches.get(person.matchId)
      if (entry && entry.match.seatOf(playerId) >= 0) {
        if (resume) {
          person.offer = false
          moveTo(person, 'game')
          entry.match.setConnected(playerId, true)
          sendGame(person.matchId)
        } else {
          person.offer = true
          moveTo(person, 'entrance')
          socket.emit('resume:offer')
        }
        return
      }
      if (person.place === 'queue' && queueOf(playerId)) {
        moveTo(person, 'queue')
        socket.emit('queue', queueView(queueOf(playerId)))
      } else if (person.place === 'room' && rooms.codeOf(playerId)) {
        moveTo(person, 'room')
        sendRoom(rooms.codeOf(playerId))
      } else {
        moveTo(person, 'entrance')
      }
    }))

    // hello 처리가 다 끝나기 전에 온 메시지는 무시한다
    const on = (event, handler) =>
      socket.on(event, safe((data) => ready && person && person.socket === socket && handler(data ?? {})))

    // 로그인한 사람이 게임 닉네임을 정한다 (계정에 저장되어 다른 기기에서도 같다)
    on('profile:name', ({ name }) => {
      if (!person.userId) return
      person.name = cleanName(name)
      store.saveNickname(person.userId, person.name).catch((error) => console.error('닉네임 저장 중 오류:', error))
      sendMe(person)
    })

    // size: 판 인원 (2, 3, 4). 이상한 값이면 4인전
    on('queue:join', ({ size }) => {
      const queue = queues.get(size) ?? queues.get(4)
      if (!isFree(person)) return
      moveTo(person, 'queue')
      queue.join({ playerId: person.playerId, name: person.name })
    })
    on('queue:leave', () => {
      if (person.place !== 'queue') return
      queueOf(person.playerId)?.leave(person.playerId)
      moveTo(person, 'entrance')
    })
    on('queue:bots', () => {
      if (person.place === 'queue') queueOf(person.playerId)?.startWithBots(person.playerId)
    })

    on('room:create', () => {
      if (!isFree(person)) return
      const code = rooms.create({ playerId: person.playerId, name: person.name })
      moveTo(person, 'room')
      sendRoom(code)
    })
    on('room:join', ({ code }) => {
      if (!isFree(person)) return
      const result = rooms.join(code, { playerId: person.playerId, name: person.name })
      if (!result.ok) return socket.emit('room:error', { error: result.error })
      moveTo(person, 'room')
      sendRoom(rooms.codeOf(person.playerId))
    })
    on('room:leave', () => {
      if (person.place !== 'room') return
      const code = rooms.leave(person.playerId)
      moveTo(person, 'entrance')
      sendRoom(code)
    })
    // 방장이 빈자리에 컴퓨터를 넣거나 뺀다 ({ add: true } 넣기, { add: false } 빼기)
    on('room:bot', ({ add }) => {
      if (person.place !== 'room') return
      const changed = add ? rooms.addBot(person.playerId) : rooms.removeBot(person.playerId)
      if (changed) sendRoom(rooms.codeOf(person.playerId))
    })
    on('room:start', () => {
      if (person.place === 'room') rooms.start(person.playerId)
    })

    on('game:action', ({ action }) => {
      const entry = matches.get(person.matchId)
      if (entry && person.place === 'game') entry.match.act(person.playerId, action)
    })
    on('game:resume', () => {
      const entry = matches.get(person.matchId)
      if (!entry || !person.offer) return
      person.offer = false
      moveTo(person, 'game')
      entry.match.setConnected(person.playerId, true)
      sendGame(person.matchId)
    })
    on('game:leave', () => {
      const entry = matches.get(person.matchId)
      if (!entry) return
      person.matchId = null
      person.offer = false
      moveTo(person, 'entrance')
      entry.match.leave(person.playerId)
    })

    socket.on('disconnect', () => {
      if (!person || socket.data.replaced || person.socket !== socket) return
      person.socket = null
      person.offer = false
      if (person.place === 'queue') queueOf(person.playerId)?.leave(person.playerId)
      if (person.place === 'room') sendRoom(rooms.leave(person.playerId))
      const entry = matches.get(person.matchId)
      if (entry) {
        person.place = 'away'
        entry.match.setConnected(person.playerId, false)
      } else {
        person.place = 'entrance'
      }
    })
  })

  return {
    // 서버를 끌 때: 진행 중인 게임의 예약을 모두 멈춘다
    close() {
      for (const entry of matches.values()) entry.match.stop()
      matches.clear()
    },
  }
}
