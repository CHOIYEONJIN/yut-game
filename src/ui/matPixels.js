// 멍석(윷을 던지는 짚 깔개) 픽셀 그림 만들기
// 진한 테두리 → 새끼줄로 감친 가장자리 → 안쪽은 짚을 엇갈려 엮은 무늬.
// 짚 무늬는 한 줄(3칸 높이)마다 6칸 길이의 짚 가닥이 밝은/어두운 색으로 번갈아 놓이고,
// 다음 줄은 반 칸(3칸) 밀려서 벽돌처럼 엇갈린다. 가닥마다 위는 밝게, 아래는 어둡게 해서 도톰해 보이게 한다.
// 돌려주는 값: [{ x, y, w, h, c }] (칸 단위, c는 CSS 이름. 실제 색은 App.css)

const STRAND = 6 // 짚 가닥 길이 (칸)
const ROW = 3 // 짚 줄 높이 (칸)
const EDGE = 3 // 테두리 + 새끼줄 가장자리 두께 (칸)

export function matPixels(w = 100, h = 50) {
  const pixels = []
  const px = (x, y, pw, ph, c) => pixels.push({ x, y, w: pw, h: ph, c })

  // 1) 진한 테두리 (모서리는 두 칸씩 깎아 둥글게)
  px(2, 0, w - 4, 1, 'mat-outline')
  px(1, 1, w - 2, 1, 'mat-outline')
  px(0, 2, w, h - 4, 'mat-outline')
  px(1, h - 2, w - 2, 1, 'mat-outline')
  px(2, h - 1, w - 4, 1, 'mat-outline')

  // 2) 새끼줄로 감친 가장자리: 2칸 두께, 4칸마다 밝은 꼬임 표시
  px(2, 1, w - 4, h - 2, 'mat-rope')
  px(1, 2, w - 2, h - 4, 'mat-rope')
  for (let x = 3; x < w - 3; x += 4) {
    px(x, 1, 1, 1, 'mat-rope-light')
    px(x + 1, 2, 1, 1, 'mat-rope-light')
    px(x, h - 3, 1, 1, 'mat-rope-light')
    px(x + 1, h - 2, 1, 1, 'mat-rope-light')
  }
  for (let y = 4; y < h - 4; y += 4) {
    px(1, y, 1, 1, 'mat-rope-light')
    px(2, y + 1, 1, 1, 'mat-rope-light')
    px(w - 3, y, 1, 1, 'mat-rope-light')
    px(w - 2, y + 1, 1, 1, 'mat-rope-light')
  }

  // 3) 안쪽 짚 무늬
  const x0 = EDGE
  const y0 = EDGE
  const x1 = w - EDGE // 끝 (포함하지 않음)
  const y1 = h - EDGE
  px(x0, y0, x1 - x0, y1 - y0, 'mat-line') // 바탕 = 줄 사이 틈 색
  for (let r = 0, y = y0; y < y1; r++, y += ROW + 1) {
    const rowH = Math.min(ROW, y1 - y)
    const shift = r % 2 === 0 ? 0 : STRAND / 2
    for (let s = -1, x = x0 - shift; x < x1; s++, x += STRAND) {
      const left = Math.max(x, x0)
      const right = Math.min(x + STRAND, x1)
      if (right <= left) continue
      const tone = (s + r) % 2 === 0 ? 'a' : 'b'
      const len = right - left
      px(left, y, len, rowH, `mat-${tone}`)
      px(left, y, len, 1, `mat-${tone}-light`) // 가닥 윗부분: 빛을 받아 밝다
      if (rowH === ROW) px(left, y + ROW - 1, len, 1, `mat-${tone}-dark`) // 아랫부분: 그늘
    }
  }
  return pixels
}
