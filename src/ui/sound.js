// 효과음: 소리 파일 없이 브라우저(Web Audio)로 만들어 낸다
// 브라우저 규칙상 화면을 한 번 누른 뒤부터 소리가 난다. 소리를 낼 수 없어도 게임은 그대로 된다.

// getCtor: 소리 장치를 만드는 함수를 돌려준다 (검사에서는 가짜를 넣는다)
export function createSound(getCtor) {
  let ctx = null
  let noise = null // "탁" 소리에 쓰는 잡음 (한 번만 만든다)

  // 소리를 내는 중에 생긴 오류가 게임을 멈추지 않게 감싼다.
  // 아직 켜지지 않았으면 아무것도 하지 않는다 (나중에 한꺼번에 울리지 않게)
  const play = (fn) => {
    if (!ctx || ctx.state !== 'running') return
    try {
      fn()
    } catch {
      // 소리만 안 난다
    }
  }

  // 시작하자마자 커졌다가 서서히 작아지는 크기 조절
  function envelope(at, volume, seconds) {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    gain.connect(ctx.destination)
    return gain
  }

  function noiseBuffer() {
    if (noise) return noise
    const length = Math.floor(ctx.sampleRate * 0.08)
    noise = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    return noise
  }

  function tone(type, from, to, at, volume, seconds) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
    osc.connect(envelope(at, volume, seconds))
    osc.start(at)
    osc.stop(at + seconds)
  }

  return {
    // 화면을 누를 때마다 부른다: 소리 장치를 만들거나, 멈춰 있으면 다시 켠다
    unlock() {
      try {
        if (!ctx) {
          const Ctor = getCtor()
          if (!Ctor) return
          ctx = new Ctor()
        }
        if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {})
      } catch {
        ctx = null
      }
    },

    // 나무 윷이 부딪히는 소리: 짧은 잡음(탁) + 속이 찬 나무 울림(통). 가락마다 높이가 조금씩 다르다
    knock() {
      play(() => {
        const at = ctx.currentTime
        const pitch = 0.88 + Math.random() * 0.26
        const src = ctx.createBufferSource()
        src.buffer = noiseBuffer()
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 2100 * pitch
        filter.Q.value = 1.6
        src.connect(filter)
        filter.connect(envelope(at, 0.45, 0.05))
        src.start(at)
        src.stop(at + 0.08)
        tone('triangle', 820 * pitch, 560 * pitch, at, 0.3, 0.09)
        tone('sine', 1640 * pitch, 1300 * pitch, at, 0.1, 0.05)
      })
    },

    // 말이 한 칸 옮겨 앉는 가벼운 소리. delay: 몇 초 뒤에 낼지
    step(delay = 0) {
      play(() => tone('sine', 620, 440, ctx.currentTime + delay, 0.18, 0.07))
    },
  }
}

// 가락마다 바닥에 닿는 때 (밀리초)
export function knockTimes(plans, totalMs, landing) {
  return plans.map((plan) => landing(plan) * totalMs)
}

// 게임에서 쓰는 소리 하나
export const sound = createSound(() => window.AudioContext ?? window.webkitAudioContext)

// 화면 어디든 누르면(또는 키를 누르면) 소리를 켠다. 앱이 시작할 때 한 번 부른다
export function installSoundUnlock(win = window) {
  for (const event of ['pointerdown', 'pointerup', 'keydown']) win.addEventListener(event, () => sound.unlock(), true)
}
