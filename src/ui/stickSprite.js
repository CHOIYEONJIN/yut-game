// 입체 윷가락 픽셀 그림 만들기
//
// 윷가락의 단면은 반원이다: 한쪽은 평평한 배, 반대쪽은 둥근 등.
// 가락이 긴 축으로 얼마나 굴렀는지(angle)와 앞뒤로 얼마나 재주넘었는지(pitch)를 받아서,
// 위에서 내려다봤을 때 보이는 모습을 작은 네모(픽셀) 목록으로 만든다.
// - angle: 0이면 배가 정면, π(180도)면 등이 정면, π/2면 옆으로 선 모습
// - pitch: 0이면 누워 있음, π/2에 가까우면 거의 세워져서 짧아 보이고 끝 단면이 보인다
//
// 방법: 단면(반원)의 테두리를 잘게 나눈 점들을 angle만큼 돌려서, 화면의 세로줄(열)마다
// 가장 앞(위)에 있는 점을 찾는다. 그 점이 배인지 등인지, 빛을 얼마나 받는지로 그 줄의 색을 정한다.
// 둥근 등은 빛을 받는 쪽은 밝고 반대쪽은 어두워서 입체로 보인다.

const R = 4 // 단면 반지름 (칸). 배가 정면이면 안쪽 폭이 2R = 8칸, 테두리까지 10칸
const LENGTH = 38 // 누워 있을 때 안쪽 길이 (칸). 테두리까지 40칸
const LIGHT = normalize(-0.45, 0.9) // 빛은 왼쪽 앞에서 온다

// 색 단계 (어두운 → 밝은). 실제 색은 App.css
const FLAT_TONES = ['px-flat-0', 'px-flat-1', 'px-flat-2', 'px-flat-3']
const ROUND_TONES = ['px-round-0', 'px-round-1', 'px-round-2', 'px-round-3', 'px-round-4']

// ✕ 무늬는 등 한가운데(β = 3π/2)에서 둥근 면을 따라 좌우 3칸씩, 6칸 폭의 띠에 그린다
const MARK_HALF = 3
const MARK_TOPS = [6, 16, 26] // 누워 있을 때 ✕ 무늬가 시작하는 줄 (안쪽 기준)

function normalize(x, y) {
  const len = Math.hypot(x, y)
  return { x: x / len, y: y / len }
}

// 단면 테두리의 점들 (몸 기준 좌표 p, q와 바깥쪽 방향 n). q = 0이 배, q < 0이 둥근 등
const OUTLINE = (() => {
  const pts = []
  const N = 120
  for (let i = 0; i <= N; i++) {
    const p = -R + (2 * R * i) / N
    pts.push({ p, q: 0, np: 0, nq: 1, flat: true })
  }
  for (let i = 0; i <= N; i++) {
    const b = Math.PI + (Math.PI * i) / N
    pts.push({ p: R * Math.cos(b), q: R * Math.sin(b), np: Math.cos(b), nq: Math.sin(b), flat: false, b })
  }
  return pts
})()

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

// 픽셀 목록 만들기: { w, h, pixels: [{ x, y, w, h, c }] } (칸 단위, c는 CSS 이름)
export function stickPixels(angle, pitch = 0, { marked = false } = {}) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  // 1) 단면을 돌려서 화면 좌우(u)와 앞뒤(v) 위치로 바꾼다
  const pts = OUTLINE.map((s) => ({
    ...s,
    u: s.p * cos - s.q * sin,
    v: s.p * sin + s.q * cos,
    nu: s.np * cos - s.nq * sin,
    nv: s.np * sin + s.nq * cos,
  }))
  const minU = Math.min(...pts.map((s) => s.u))
  const maxU = Math.max(...pts.map((s) => s.u))
  const inW = Math.max(1, Math.round(maxU - minU)) // 안쪽 폭 (칸). 테두리는 이 바깥에 두른다
  const colW = (maxU - minU) / inW

  // 2) 세로줄마다 가장 앞에 있는 점 = 그 줄에서 보이는 면
  const columns = Array.from({ length: inW }, (_, k) => {
    const lo = minU + k * colW
    const hi = lo + colW
    let best = null
    for (const s of pts) {
      if (s.u >= lo - 0.01 && s.u <= hi + 0.01 && (!best || s.v > best.v)) best = s
    }
    return best
  })

  // 3) 길이와 끝 단면: 재주넘어 세워질수록 짧아지고 끝 단면이 커진다
  const along = Math.abs(Math.cos(pitch))
  const up = Math.abs(Math.sin(pitch))
  const inH = Math.max(2, Math.round(LENGTH * along + R * up)) // 안쪽 길이
  const capRows = Math.min(inH, Math.max(1, Math.round(3 * along + R * up))) // 잘린 나무 단면 (밝은 색)
  const scaleRow = (row) => 1 + Math.round((row * inH) / LENGTH)
  const w = inW + 2
  const h = inH + 2

  const pixels = []
  const px = (x, y, c, pw = 1, ph = 1) => pixels.push({ x, y, w: pw, h: ph, c })

  // 테두리: 진한 색 네모 (모서리는 한 칸씩 깎아 둥글게)
  px(1, 0, 'px-outline', inW, 1)
  px(0, 1, 'px-outline', w, inH)
  px(1, h - 1, 'px-outline', inW, 1)

  // 안쪽: 줄마다 빛 받는 정도에 맞는 색
  columns.forEach((s, k) => {
    if (!s) return
    const light = clamp(s.nu * LIGHT.x + s.nv * LIGHT.y, 0, 0.999)
    const tones = s.flat ? FLAT_TONES : ROUND_TONES
    px(k + 1, 1, 'px-cap', 1, capRows)
    if (inH - capRows > 0) px(k + 1, 1 + capRows, tones[Math.floor(light * tones.length)], 1, inH - capRows)
  })
  // 끝 단면 아래 그림자 한 줄 (충분히 길 때만)
  if (inH >= 16) px(1, 1 + capRows, 'px-outline-soft', inW, 1)

  // ✕ 무늬: 등 가운데 띠에 있는 줄만. 둥근 면을 따라 잰 위치(0~5칸)로 ✕ 모양을 찍는다
  if (inH >= 16) {
    columns.forEach((s, k) => {
      if (!s || s.flat) return
      const along = R * (s.b - 1.5 * Math.PI) + MARK_HALF // 띠 왼쪽 끝에서 잰 거리 (칸)
      if (along < 0 || along >= 2 * MARK_HALF) return
      const c = Math.floor(along)
      for (const top of MARK_TOPS) {
        for (let d = 0; d < 6; d++) {
          if (c === d || c === 5 - d) px(k + 1, scaleRow(top + d), 'px-mark')
        }
      }
    })
  }

  // 빽도 표시: 배 가운데 아래쪽의 빨간 점 (배가 보일 때만)
  if (marked && inH >= 16) {
    columns.forEach((s, k) => {
      if (s?.flat && Math.abs(s.p) < 1.1) px(k + 1, scaleRow(33), 'px-backdo', 1, Math.max(1, Math.round((2 * inH) / LENGTH)))
    })
  }

  return { w, h, pixels }
}
