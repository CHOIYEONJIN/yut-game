// 던지기 버튼을 "누르고 있다가 떼기" (화면을 모르는 순수한 동작)
// 게이지는 손맛을 위한 연출이라 얼마나 찼는지 재지도, 넘기지도 않는다. 결과는 서버가 정한다.
// onChange(누르는 중인지), onThrow(): 손을 뗐을 때
export function createHold({ onThrow, onChange }) {
  let holder = null // 지금 누르고 있는 손가락 번호 또는 'key' (누르지 않으면 null)

  const stop = () => {
    holder = null
    onChange(false)
  }
  return {
    press(id) {
      if (holder !== null) return // 두 번째 손가락, 키보드 반복 입력은 무시
      holder = id
      onChange(true)
    },
    release(id) {
      if (holder !== id) return
      stop()
      onThrow()
    },
    // 전화, 창 전환, 시간 초과처럼 중간에 끊겼을 때: 던지지 않는다
    cancel() {
      if (holder !== null) stop()
    },
  }
}
