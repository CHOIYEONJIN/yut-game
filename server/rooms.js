// 친선대전 방과 초대코드
// 방장이 방을 만들면 초대코드가 생기고, 친구가 그 코드로 들어온다.
// 방장은 빈자리에 컴퓨터를 넣거나 뺄 수 있다 (사람 + 컴퓨터 합쳐 4자리까지).
// 사람과 컴퓨터를 합쳐 2명 이상이면 방장이 시작한다. 넣은 컴퓨터만큼만 자리가 생긴다.
import { MAX_PLAYERS } from './matchmaking.js'

// 초대코드에 쓰는 글자 (헷갈리는 O, 0, I, 1은 뺐다)
export const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 4

export function createRooms({ startMatch, random = Math.random }) {
  // code → { code, players: [{ playerId, name }], bots: 컴퓨터 수, started }  (players[0]이 방장)
  const rooms = new Map()

  // 아직 없는 새 코드를 만든다
  function newCode() {
    for (;;) {
      let code = ''
      for (let i = 0; i < CODE_LENGTH; i++) code += CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]
      if (!rooms.has(code)) return code
    }
  }

  // 화면에서 온 코드는 글자일 때만 찾는다 (이상한 값이 와도 서버가 멈추지 않게)
  const find = (code) => (typeof code === 'string' ? rooms.get(code.trim().toUpperCase()) : undefined)

  // 이 사람이 들어가 있는 "시작 전" 방의 코드.
  // 시작한 방은 게임이 끝날 때까지 남아 있지만, 그 게임에서 나간 사람이 새 방에 들어갈 수 있도록 건너뛴다.
  function codeOf(playerId) {
    for (const room of rooms.values()) {
      if (!room.started && room.players.some((p) => p.playerId === playerId)) return room.code
    }
    return null
  }

  // 이 사람이 방장인 "시작 전" 방 (방장이 아니면 undefined)
  function hostRoom(playerId) {
    const room = rooms.get(codeOf(playerId))
    return room && room.players[0].playerId === playerId ? room : undefined
  }

  return {
    create({ playerId, name }) {
      const code = newCode()
      rooms.set(code, { code, players: [{ playerId, name }], bots: 0, started: false })
      return code
    },

    join(code, { playerId, name }) {
      const room = find(code)
      if (!room) return { ok: false, error: 'NOT_FOUND' }
      if (room.started) return { ok: false, error: 'STARTED' }
      if (room.players.some((p) => p.playerId === playerId)) return { ok: true }
      if (room.players.length >= MAX_PLAYERS) return { ok: false, error: 'FULL' }
      // 컴퓨터가 자리를 다 채웠으면 컴퓨터 하나를 빼고 사람이 앉는다 (사람이 우선)
      if (room.players.length + room.bots >= MAX_PLAYERS) room.bots--
      room.players.push({ playerId, name })
      return { ok: true }
    },

    // 시작 전 방에서 나간다. 방장이 나가면 다음 사람이 방장(목록의 첫 사람), 아무도 없으면 방 삭제
    leave(playerId) {
      const code = codeOf(playerId)
      const room = rooms.get(code)
      if (!room) return null
      room.players = room.players.filter((p) => p.playerId !== playerId)
      if (room.players.length === 0) rooms.delete(code)
      return code
    },

    // 방장이 빈자리에 컴퓨터를 넣는다 (자리가 남아 있을 때만)
    addBot(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.players.length + room.bots >= MAX_PLAYERS) return false
      room.bots++
      return true
    },

    // 방장이 컴퓨터 하나를 뺀다
    removeBot(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.bots === 0) return false
      room.bots--
      return true
    },

    // 방장이고, 사람과 컴퓨터를 합쳐 2명 이상이고, 아직 시작 전일 때만 시작
    start(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.players.length + room.bots < 2) return false
      room.started = true
      const seats = room.players.map((p) => ({ playerId: p.playerId, name: p.name, kind: 'human' }))
      for (let n = 1; n <= room.bots; n++) seats.push({ playerId: null, name: `컴퓨터${n}`, kind: 'bot' })
      startMatch(room.code, seats)
      return true
    },

    // 게임이 끝나면 방을 지운다
    end(code) {
      rooms.delete(code)
    },

    codeOf,
    members: (code) => (rooms.get(code)?.players ?? []).map((p) => p.playerId),

    view(code) {
      const room = rooms.get(code)
      if (!room) return null
      return { code: room.code, players: room.players.map((p) => p.name), hostIndex: 0, started: room.started, bots: room.bots }
    },
  }
}
