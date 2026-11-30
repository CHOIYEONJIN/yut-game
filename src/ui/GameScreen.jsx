// 게임 화면 (온라인): 왼쪽 윷판과 출발 대기 | 오른쪽 조작부 | 맨 아래 플레이어 바
// 자리는 gameLayout.js가 화면 크기에 맞춰 계산한다 (스크롤 없이 한 화면에)
// 규칙 판단은 서버가 한다. 이 화면은 서버가 보낸 게임 모습(view)을 그리고,
// 내 차례일 때 고른 행동(던지기, 이동)을 onAction으로 서버에 보낼 뿐이다.
import { useEffect, useRef, useState } from 'react'
import Board from './Board.jsx'
import { getLegalMoves } from '../rules/game.js'
import { RESULT_LABELS } from '../rules/yut.js'
import { stacksOnOwnPiece, pieceChoices, isCancelTap, routeText } from './selection.js'
import { STEP_MS, MOVE_END_MS, moveFrames } from '../rules/motion.js'
import { takeNext, hidePieces, sameMoment } from './playback.js'
import { gameLayout } from './gameLayout.js'
import { useStage } from './Stage.jsx'
import { sound } from './sound.js'
import TurnToast from './TurnToast.jsx'
import ThrowPanel from './ThrowPanel.jsx'
import HomeDock from './HomeDock.jsx'
import FinishSpot from './FinishSpot.jsx'
import PlayerBar from './PlayerBar.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { useCountdown } from './useCountdown.js'

// 윷가락이 날아가서 멈추기까지의 시간 (밀리초). 서버의 rollMs와 맞춘다.
const ROLL_MS = 1400
// 말이 처음 떠나기 전의 아주 짧은 시간 (출발 칸을 그린 뒤 미끄러지기 시작하게)
const FIRST_STEP_MS = 60
// 말이 다음 칸에 닿는 때 (초). 이때 이동음을 낸다 (App.css의 미끄러지는 시간에 맞춤)
const STEP_SOUND_DELAY = 0.19
// 가끔(이 확률로) 가락 하나가 오뚜기처럼 흔들리다 넘어갈까 말까 하는 장면을 보여 준다
// (결과가 등이면 넘어가고, 배면 버티다 돌아온다).
// 그때는 전체 굴림 시간을 WOBBLE_MS만큼 늘린다 (화면 연출일 뿐, 결과는 서버가 이미 정했다)
const WOBBLE_CHANCE = 0.25
const WOBBLE_MS = 500

// props
// - view: 서버가 보낸 게임 모습 { state, seats, auto, turnMsLeft, throwSeq }
// - mySeat: 내 자리 번호
// - onAction(action): { type: 'throw' } 또는 { type: 'move', move: { resultIndex, pieceId, route } }
// - onLeave(): 게임 나가기
export default function GameScreen({ view, mySeat, onAction, onLeave }) {
  const [shown, setShown] = useState(view) // 지금 화면에 그리는 모습 (굴러가는 동안은 이전 모습)
  const [rollingSticks, setRollingSticks] = useState(null) // 굴러가는 중이면 새 윷가락 모양
  const [rollKey, setRollKey] = useState(0)
  const [wobbleIndex, setWobbleIndex] = useState(null) // 오뚜기 장면을 보여 줄 가락 번호 (없으면 null)
  const [moving, setMoving] = useState(null) // 한 칸씩 움직이는 중인 말 (없으면 null)
  const [pickedPiece, setPickedPiece] = useState(null) // 고른 말 id
  const [sent, setSent] = useState(false) // 행동을 보내고 서버의 답을 기다리는 중 (두 번 누르기 방지)

  // 서버에서 온 모습들을 순서대로 보여 준다. 던진 모습이면 먼저 윷가락을 굴리고, 옮긴 모습이면 말을 한 칸씩 움직인다.
  const queueRef = useRef([])
  const busyRef = useRef(false)
  const shownRef = useRef(view)
  const timerRef = useRef(null)

  useEffect(() => {
    const show = (next) => {
      const same = sameMoment(shownRef.current, next)
      shownRef.current = next
      setShown(next)
      if (same) return // 누가 끊기거나 돌아온 소식뿐: 고르던 것을 그대로 둔다
      setPickedPiece(null)
      setSent(false)
    }
    const later = (fn, ms) => {
      timerRef.current = setTimeout(fn, ms)
    }
    const finishWith = (next) => {
      busyRef.current = false
      setRollingSticks(null)
      setMoving(null)
      show(next)
      pump()
    }
    // 말을 한 칸씩 옮긴다. 그동안 화면은 이전 모습이라 잡힐 말도 도착할 때까지 남아 있다
    const playMove = (next) => {
      const move = next.state.lastMove
      const frames = moveFrames(move)
      const step = (i) => {
        setMoving({ ids: move.pieceIds, owner: move.owner, count: move.pieceIds.length, at: frames[i] })
        if (i > 0) sound.step(STEP_SOUND_DELAY)
        if (i === frames.length - 1) later(() => finishWith(next), MOVE_END_MS)
        else later(() => step(i + 1), i === 0 ? FIRST_STEP_MS : STEP_MS)
      }
      busyRef.current = true
      step(0)
    }
    const playRoll = (next) => {
      busyRef.current = true
      const sticks = next.state.lastSticks ?? { faces: [false, false, false, false], out: [false, false, false, false] }
      const wobble = pickWobble(sticks)
      setRollingSticks(sticks)
      setWobbleIndex(wobble)
      setRollKey((k) => k + 1)
      later(() => finishWith(next), wobble === null ? ROLL_MS : ROLL_MS + WOBBLE_MS)
    }
    const pump = () => {
      if (busyRef.current) return
      const taken = takeNext(queueRef.current, shownRef.current, document.hidden)
      if (!taken) return
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (taken.anim === 'roll' && !reduceMotion) playRoll(taken.next)
      else if (taken.anim === 'move') playMove(taken.next) // 움직임 줄이기에서는 미끄러짐 없이 칸마다 자리만 바뀐다 (App.css)
      else finishWith(taken.next)
    }
    queueRef.current.push(view)
    pump()
  }, [view])

  // 화면을 떠나면 굴림, 이동 예약을 지운다
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const { state, seats } = shown
  const player = state.players[state.current]
  const rolling = Boolean(rollingSticks)
  // 내가 지금 조작할 수 있는지: 최신 모습이고, 내 차례이고, 컴퓨터가 대신 두는 중이 아님
  const canAct = !rolling && !moving && !sent && sameMoment(shown, view) && state.current === mySeat && !shown.auto && state.phase !== 'over'
  const seconds = useCountdown(rolling || moving ? null : shown.turnMsLeft, shown)

  const moves = canAct ? getLegalMoves(state) : []
  // 고를 수 있는 말: 모인 결과 중 하나라도 써서 움직일 수 있는 말
  // (말을 고른 동안에는 다른 말을 바로 고르지 않는다. 판 밖을 눌러 취소한 뒤 고른다)
  const clickableIds = pickedPiece === null ? [...new Set(moves.map((m) => m.pieceId))] : []
  // 고른 말이 갈 수 있는 자리들 (자리마다 어떤 결과를 쓰는지 붙어 있다)
  const choices = pickedPiece === null ? [] : pieceChoices(state, moves, pickedPiece)

  const targets = choices.map(({ move: m, result }, i) => ({
    key: String(i),
    to: m.to,
    finishes: m.finishes,
    stacks: stacksOnOwnPiece(state, m), // 내 말 위로 가면 "업기"라고 표시
    resultLabel: RESULT_LABELS[result], // 자리 위에 "도", "걸"처럼 쓸 결과를 적는다
    label: `${RESULT_LABELS[result]}: ${m.finishes ? '완주' : `${routeText(m.route)}${m.to}번 칸으로 이동`}`,
  }))

  const act = (action) => {
    setSent(true)
    onAction(action)
  }

  // 도착 칸이나 완주 자리를 누르면 그 이동을 서버에 보낸다
  const chooseTarget = (key) => {
    const { resultIndex, pieceId, route } = choices[Number(key)].move
    act({ type: 'move', move: { resultIndex, pieceId, route } })
  }

  // 말을 고른 동안(아직 이동을 정하기 전): 판 밖을 누르거나 Esc를 누르면 선택만 지운다. 서버에는 아무것도 보내지 않는다
  const choosing = canAct && pickedPiece !== null
  const cancelOnTap = (e) => {
    if (!choosing || !isCancelTap(e.target)) return
    e.stopPropagation() // 취소하는 누름은 다른 동작을 하지 않는다
    setPickedPiece(null)
  }
  useEffect(() => {
    if (!choosing) return
    const onKey = (e) => e.key === 'Escape' && setPickedPiece(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choosing])

  // 움직이는 중인 말은 원래 자리에서 빼고 따로 그린다
  const drawn = hidePieces(state, moving?.ids ?? [])

  const isMe = state.current === mySeat
  const layout = gameLayout(useStage())
  const [leaving, setLeaving] = useState(false) // 정말 나갈지 묻는 중인지

  // 버튼 자리에 무엇을 보여 줄지
  const stage =
    canAct && state.phase === 'throw' ? 'throw' : moves.length === 0 ? 'wait' : pickedPiece === null ? 'pick' : 'target'
  const waitingText = rolling ? '던지는 중…' : moving ? '말이 움직이는 중…' : isMe ? '' : `${player.name}의 차례를 기다리는 중…`

  return (
    <div className="game" onClickCapture={cancelOnTap}>
      <div className={moving ? 'game-board moving' : 'game-board'} style={layout.board}>
        <Board
          state={drawn}
          moving={moving}
          clickablePieceIds={clickableIds}
          selectedPieceId={choosing ? pickedPiece : null}
          targets={targets}
          hitRadius={Math.ceil((22 * 700) / Math.max(1, layout.board.width))}
          onPieceClick={setPickedPiece}
          onTargetClick={chooseTarget}
        />
        <TurnToast current={state.current} phase={state.phase} auto={shown.auto} mySeat={mySeat} />
      </div>

      <button
        type="button"
        className="leave"
        style={layout.leave}
        onClick={() => setLeaving(true)}
      >
        나가기
      </button>

      <div className="game-finish" style={layout.finish}>
        <FinishSpot target={targets.find((t) => t.finishes)} onClick={chooseTarget} width={layout.finish.width} height={layout.finish.height} />
      </div>

      <div className="game-home" style={layout.home}>
        <HomeDock
          state={drawn}
          clickablePieceIds={clickableIds}
          selectedPieceId={choosing ? pickedPiece : null}
          onPieceClick={setPickedPiece}
          size={layout.home.width}
        />
      </div>

      <aside className="game-panel" style={layout.panel}>
        {/* 윷가락 그림: 굴러가는 중이면 새 결과의 모양을, 아니면 마지막 결과를 보여 준다 */}
        <ThrowPanel
          title={isMe ? '내 차례' : `${player.name} 차례`}
          seconds={seconds}
          auto={shown.auto}
          message={state.message}
          messageKey={`${shown.throwSeq}-${state.current}-${state.pool.length}`}
          pool={state.pool}
          stage={stage}
          sticksProps={{
            sticks: rollingSticks ?? state.lastSticks,
            rolling,
            rollKey,
            rollMs: ROLL_MS,
            wobbleIndex,
            wobbleMs: WOBBLE_MS,
            resultLabel: state.lastThrow ? RESULT_LABELS[state.lastThrow] : null,
          }}
          matSize={layout.matSize}
          buttonHeight={layout.buttonHeight}
          onThrow={() => act({ type: 'throw' })}
          waitingText={waitingText}
        />
      </aside>

      <div className="game-bar" style={layout.bar}>
        <PlayerBar state={state} seats={seats} mySeat={mySeat} />
      </div>

      {leaving && (
        <ConfirmDialog
          text="정말 게임에서 나갈까요? 내 자리는 끝까지 컴퓨터가 둡니다"
          yes="나가기"
          no="계속하기"
          onYes={onLeave}
          onNo={() => setLeaving(false)}
        />
      )}
    </div>
  )
}

// 오뚜기 장면을 보여 줄 가락 고르기: 가끔(WOBBLE_CHANCE), 멍석 위의 가락 중 하나
function pickWobble(sticks) {
  const candidates = sticks.out.map((_, i) => i).filter((i) => !sticks.out[i])
  if (candidates.length === 0 || Math.random() >= WOBBLE_CHANCE) return null
  return candidates[Math.floor(Math.random() * candidates.length)]
}
