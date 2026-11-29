// 빠른대전 기다리는 줄 (인원마다 줄이 하나: 2인전, 3인전, 4인전)
// - size: 이 줄의 판 인원 (2~4)
// - 혼자면 자동으로 시작하지 않는다 ("컴퓨터와 바로 하기"로 직접 시작, 빈자리는 컴퓨터)
// - 2명 이상이면 30초를 세고, 끝나면 남은 빈자리를 컴퓨터로 채워 size명으로 시작한다
// - size명이 차면 바로 시작한다
export const MAX_PLAYERS = 4

// 빈자리를 컴퓨터로 채운 자리 목록 (컴퓨터1, 컴퓨터2 … 순서). size명이 될 때까지 채운다
function fillWithBots(players, size) {
  const seats = players.map((p) => ({ playerId: p.playerId, name: p.name, kind: 'human' }))
  for (let n = 1; seats.length < size; n++) {
    seats.push({ playerId: null, name: `컴퓨터${n}`, kind: 'bot' })
  }
  return seats
}

export function createQueue({ size = MAX_PLAYERS, countdownMs = 30000, onUpdate = () => {}, startMatch }) {
  let players = [] // 들어온 순서대로 { playerId, name }
  let timer = null
  let countdownStart = null // 세기 시작한 시각 (세는 중이 아니면 null)

  function stopCountdown() {
    clearTimeout(timer)
    timer = null
    countdownStart = null
  }

  // 지금 줄에 있는 사람들로 게임을 시작하고 줄을 비운다
  function launch() {
    const seats = fillWithBots(players, size)
    players = []
    stopCountdown()
    startMatch(seats)
    onUpdate(view())
  }

  // 사람 수에 맞게 세기를 시작하거나 멈춘다
  function refresh() {
    if (players.length >= size) return launch()
    if (players.length >= 2 && countdownStart === null) {
      countdownStart = Date.now()
      timer = setTimeout(launch, countdownMs)
    } else if (players.length < 2) {
      stopCountdown()
    }
    onUpdate(view())
  }

  function view() {
    return {
      players: players.map((p) => p.name),
      msLeft: countdownStart === null ? null : Math.max(0, countdownMs - (Date.now() - countdownStart)),
    }
  }

  const has = (playerId) => players.some((p) => p.playerId === playerId)

  return {
    join({ playerId, name }) {
      if (has(playerId)) return
      players.push({ playerId, name })
      refresh()
    },
    leave(playerId) {
      if (!has(playerId)) return
      players = players.filter((p) => p.playerId !== playerId)
      refresh()
    },
    // 줄에 그 사람 혼자일 때만 컴퓨터 3명과 바로 시작
    startWithBots(playerId) {
      if (players.length !== 1 || players[0].playerId !== playerId) return false
      launch()
      return true
    },
    has,
    members: () => players.map((p) => p.playerId),
    view,
  }
}
