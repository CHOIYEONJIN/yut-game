// 서버에서 온 게임 모습들을 어떤 연출로 보여 줄지 정한다 (화면과 시간을 모르는 순수한 계산)

const MAX_BACKLOG = 3 // 이보다 많이 밀리면 연출 없이 최신 모습으로 맞춘다

const moveSeq = (view) => view.state.lastMove?.seq ?? 0

// 기다리는 모습들(queue)에서 다음에 보여 줄 것을 꺼낸다.
// 돌려주는 값: { next: 보여 줄 모습, anim: 'roll'(윷 굴리기) | 'move'(말 움직이기) | null(바로) }, 없으면 null
export function takeNext(queue, shown, hidden) {
  if (queue.length === 0) return null
  if (hidden || queue.length > MAX_BACKLOG) {
    const next = queue[queue.length - 1]
    queue.length = 0
    return { next, anim: null }
  }
  const next = queue.shift()
  if (next.throwSeq > shown.throwSeq) return { next, anim: 'roll' }
  if (moveSeq(next) > moveSeq(shown)) return { next, anim: 'move' }
  return { next, anim: null }
}

// 두 모습이 게임에서 같은 순간인지 (누가 끊기거나 돌아온 소식만 다르고 던지기·이동·차례는 그대로).
// 같은 순간이면 누르고 있던 던지기 버튼이나 고른 말을 풀지 않는다.
export function sameMoment(a, b) {
  return (
    a.throwSeq === b.throwSeq &&
    a.auto === b.auto &&
    a.state.current === b.state.current &&
    a.state.phase === b.state.phase &&
    moveSeq(a) === moveSeq(b)
  )
}

// 움직이는 동안 그 말들을 원래 자리에서 빼고 그리기 위한 상태 (움직이는 말은 따로 그린다)
export function hidePieces(state, ids) {
  if (ids.length === 0) return state
  return { ...state, pieces: state.pieces.map((p) => (ids.includes(p.id) ? { ...p, status: 'moving', pos: null } : p)) }
}
