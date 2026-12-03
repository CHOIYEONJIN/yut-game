// 로비, 대기실의 자리 계산 (화면 크기 → 각 부분의 위치와 크기)
// 휴대폰 가로(844×390)를 기준으로 짜고, PC처럼 큰 화면에서는 통째로 키워서(scale) 보여 준다.

const GAP = 8
const BASE = { w: 844, h: 390 } // 이보다 크면 키운다
const MIN = { w: 667, h: 331 } // 이보다 작으면 줄인다

// 화면 → { scale, W, H: 그릴 크기, L, T, R, B: 노치를 피한 안쪽 }
export function fitScreen({ width, height, safe = {} }) {
  const shrink = Math.min(width / MIN.w, height / MIN.h)
  const scale = shrink < 1 ? shrink : Math.max(1, Math.min(width / BASE.w, height / BASE.h))
  const side = (name) => Math.max(14, Math.ceil((safe[name] ?? 0) / scale))
  const edge = (name) => GAP + Math.ceil((safe[name] ?? 0) / scale)
  const W = width / scale
  const H = height / scale
  return { scale, W, H, L: side('left'), T: edge('top'), R: Math.floor(W - side('right')), B: Math.floor(H - edge('bottom')) }
}

const box = (left, top, width, height) => ({ left: Math.floor(left), top: Math.floor(top), width: Math.floor(width), height: Math.floor(height) })

// 로비: 위에 이름과 로그인, 왼쪽에 현판과 윷판, 오른쪽에 나무 팻말 세 개
// village: 맵(눈꽃마을) 안에서 열렸으면 왼쪽 위 구석에 "마을로" 버튼 자리를 만들고 이름 팻말을 그만큼 오른쪽으로 민다
export function lobbyLayout({ L, T, R, B }, { village = false } = {}) {
  const y = T + 54
  const area = B - y
  const bw = Math.min(330, (R - L) * 0.4)
  const bh = Math.min(92, (area - GAP * 2) / 3)
  const bx = R - Math.floor(bw)
  const leftW = bx - L - 24
  const logoW = Math.min(400, leftW)
  const logoH = Math.min(150, area * 0.38)
  const art = Math.min(220, area - logoH - 12)
  const villageW = 92 // 대기실의 "나가기" 버튼과 같은 크기
  const nameX = village ? L + villageW + GAP : L
  return {
    ...(village && { village: box(L, T, villageW, 44) }),
    name: box(nameX, T, 200, 44),
    login: box(R - 268, T, 268, 44),
    logo: box(L + (leftW - logoW) / 2, y, logoW, logoH),
    art: box(L + (leftW - art) / 2, y + logoH + 10, art, art),
    buttons: [0, 1, 2].map((i) => box(bx, y + i * (Math.floor(bh) + GAP), bw, bh)),
  }
}

// 대기실: 위에 나가기·방 이름·초대코드, 가운데 자리 네 장, 오른쪽 아래에 시작
export function roomLayout({ L, T, R, B }) {
  const codeW = 228
  const titleW = Math.min(220, R - L - 2 * (codeW + 12))
  const y = T + 58
  const startH = 66
  const gap = 10
  const w = Math.floor((R - L - gap * 3) / 4)
  return {
    leave: box(L, T, 92, 44),
    title: box((L + R - titleW) / 2, T, titleW, 48),
    code: box(R - codeW, T, codeW, 46),
    seats: [0, 1, 2, 3].map((i) => box(L + i * (w + gap), y, w, B - y - startH - 10)),
    hint: box(L, B - startH + 10, R - L - 212, startH - 10),
    start: box(R - 200, B - startH, 200, startH),
  }
}
