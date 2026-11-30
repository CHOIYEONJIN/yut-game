# 윷놀이 가로 배치 (5단계 중 1단계) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 휴대폰 가로 화면에서 스크롤 없이 4인전 한 판을 할 수 있게 게임 화면을 다시 배치한다.

**Architecture:** 화면 크기를 받아 자리(px)를 정하는 순수 함수(`gameLayout.js`)를 만들고, `GameScreen`은 그 자리에 부품을 놓기만 한다. 규칙과 서버는 바꾸지 않는다. 부품은 윷판, 출발 대기, 완주 자리, 나무판, 플레이어 바로 나눈다.

**Tech Stack:** React 19, Vite 8, Vitest 5. 새 라이브러리는 넣지 않는다.

**Spec:** `docs/superpowers/specs/2026-11-30-yut-landscape-lobby-design.md` (4장)

## Global Constraints

- 작업 브랜치 `landscape` (`main`에서 만든다). `main`에 합치기와 push는 사용자가 말할 때만.
- 코드에 한국어 주석. 커밋 메시지는 한국어, 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- `src/rules`, `server`, `src/net`은 바꾸지 않는다. 기존 테스트 198개가 계속 통과한다.
- 이번 단계에 넣지 않는 것: 아우라, 판 밖을 눌러 취소, 중앙 길 고르기(2단계), 한 칸씩 이동(3단계), 게이지, 차례 안내, 효과음(4단계), 로비(5단계).
  고를 수 있는 말의 점선 고리와 도착 칸 표시, `다른 말 고르기` 버튼은 2단계까지 지금 모습을 쓴다. 게이지 자리 18px은 비워 둔다.
- 기준 크기: 844×390(좌우 노치 44), 844×340(좌우 노치 44), 667×331(노치 0).
- 윷판은 네모. 누르는 영역은 44×44px 이상. 던지기 버튼 높이 64px 이상.
- 입구, 방, 대기 화면은 바꾸지 않는다.

## Review Focus

1. 노치가 한쪽에만 있음 → 그쪽만 피하고 아무것도 겹치지 않는다. (Task 1)
2. 결과가 5개 쌓임 → 줄바꿈 없이 작아져서 한 줄에 다 보이고 버튼을 밀지 않는다. (Task 4)
3. 닉네임 10글자인 네 명이 모두 자동 진행이거나 나감 → 한 줄, 이름만 …으로 줄고 완주 수는 잘리지 않는다. (Task 3, 5)
4. 완주할 수 있는데 출발 대기 말도 있음 → 완주 자리와 출발 대기가 겹치지 않고 따로 눌린다. (Task 1, 3)
5. 게임 중 세로로 돌렸다가 돌아옴 → 게임과 고른 말이 그대로 있다. PC의 좁고 긴 창에는 회전 안내가 뜨지 않는다. (Task 5)

## 파일

| 파일 | 하는 일 |
|---|---|
| `src/ui/gameLayout.js` (새로) | 화면 크기 → 각 영역의 자리 |
| `src/ui/useViewport.js` (새로) | 지금 화면 크기와 노치를 읽는 훅 |
| `src/ui/HomeDock.jsx` (새로) | 출발 대기 말 |
| `src/ui/FinishSpot.jsx` (새로) | 완주 자리 |
| `src/ui/PlayerBar.jsx` (새로) | 맨 아래 플레이어 한 줄 |
| `src/ui/RotateNotice.jsx` (새로) | 세로일 때 회전 안내 |
| `src/ui/ThrowPanel.jsx` (새로) | 오른쪽 조작부 |
| `src/ui/Board.jsx`, `pixelArt.js` | 판만 꽉 차게, 말 크게, 누르는 영역 |
| `src/ui/YutSticks.jsx`, `matPixels.js` | 둥근 나무판 |
| `src/ui/GameScreen.jsx`, `App.css`, `index.html` | 조립 |
| `src/ui/HomeTray.jsx` | 지운다 (HomeDock, PlayerBar가 대신함) |

---

### Task 1: 자리 계산

**Files:** Create `src/ui/gameLayout.js`; Test `src/ui/__tests__/gameLayout.test.js`

**Interfaces — Produces:** `gameLayout({ width, height, safe = { left: 0, right: 0, top: 0, bottom: 0 } })`
→ `{ bar, board, finish, home, leave, panel, buttonHeight, matSize }`. 앞의 여섯은 `{ left, top, width, height }`(정수 px).

- [ ] **Step 1: 실패하는 검사 쓰기**

```js
const N = { left: 44, right: 44, top: 0, bottom: 0 }
const SIZES = [
  [844, 390, N, 330], [844, 340, N, 280], [667, 331, undefined, 271],
  [844, 390, { ...N, right: 0 }, 330], [844, 390, { ...N, bottom: 21 }, 300],
  [1366, 768, undefined, 600], [1920, 1080, undefined, 850],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

test.each(SIZES)('%i×%i: 모두 화면 안, 겹침 없음, 윷판은 네모', (width, height, safe, minBoard) => {
  const g = gameLayout({ width, height, safe })
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  const boxes = [g.bar, g.board, g.finish, g.home, g.leave, g.panel]
  for (const b of boxes) {
    expect(b.left).toBeGreaterThanOrEqual(s.left)
    expect(b.top).toBeGreaterThanOrEqual(s.top)
    expect(b.left + b.width).toBeLessThanOrEqual(width - s.right)
    expect(b.top + b.height).toBeLessThanOrEqual(height - s.bottom)
  }
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  expect(g.board.width).toBe(g.board.height)
  expect(g.board.width).toBeGreaterThanOrEqual(minBoard)
  for (const b of [g.finish, g.home, g.leave]) expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44)
  expect(g.buttonHeight).toBeGreaterThanOrEqual(64)
  expect(g.matSize).toBeGreaterThanOrEqual(90)
})

test('출발 대기는 윷판 오른쪽 아래 바로 바깥, 완주 자리는 그 바로 위', () => {
  const { board, home, finish } = gameLayout({ width: 844, height: 390, safe: N })
  expect(home.left - (board.left + board.width)).toBeLessThanOrEqual(6)
  expect(home.top + home.height).toBe(board.top + board.height)
  expect(finish.left).toBe(home.left)
  expect(home.top - (finish.top + finish.height)).toBeLessThanOrEqual(6)
})
```

- [ ] **Step 2:** `npx vitest run src/ui/__tests__/gameLayout.test.js` → FAIL (파일 없음)
- [ ] **Step 3: `gameLayout` 구현.** 순서와 값:
  1. 여백 6. 바 높이: 높이 350 미만 38, 500 미만 42, 그 밖 56.
  2. 남은 높이 = height − 노치 위아래 − 바 − 여백 3개.
  3. 조작부 너비 = width의 23%, 최소 150, 최대 196(높이 500 미만) 또는 340. 오른쪽 끝.
  4. 대기 칸 너비 = 높이 350 미만 80, 500 미만 92, 그 밖 140. 높이 = 너비 + 18.
  5. 윷판 한 변 = min(남은 높이, 남은 너비 − 간격). 윷판과 대기 칸을 한 덩어리로 조작부 왼쪽 공간의 가운데에.
  6. 나가기는 대기 칸 열의 맨 위(높이 44), 완주 자리는 대기 바로 위(높이 48).
  7. 버튼 64(높이 500 이상 88). 나무판 = min(조작부 너비 − 8, 조작부 높이 − 차례 22 − 결과 36 − 게이지 18 − 버튼 − 간격 24).
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** 커밋 `가로 화면 자리 계산 추가`

### Task 2: 윷판

**Files:** Modify `src/ui/Board.jsx`, `src/ui/pixelArt.js`; Test `src/ui/__tests__/board.test.jsx`

**Interfaces — Produces:** `<Board ... hitRadius />` — 다른 props는 지금과 같고, `hitRadius`는 윷판 좌표 단위(44px 지름이 되게 `22 * 700 / 윷판 px`). `targets` 중 `finishes`는 그리지 않는다.

- [ ] **Step 1: 실패하는 검사 쓰기** (`react-dom/server`의 `renderToStaticMarkup`, 상태는 `createGame`과 helpers의 `setPiece`)
  - `윷판은 나무 테두리까지만 그린다`: 결과에 `viewBox="-50 -50 700 700"`, `출발점` 글자 없음
  - `고를 수 있는 말에는 누르는 영역이 있다`: `hitRadius={56}`, 5번 칸 말이 클릭 가능 → `class="hit"`인 circle이 1개, `r="56"`
  - `완주 후보는 판에 그리지 않는다`: targets에 `finishes: true` 하나 → `class="target"` 없음
  - `완주 대기 글자는 판 안에 있다`: waiting 말 → `완주 대기 중` 글자의 y가 650 이하, `text-anchor="end"`, x가 640 이하
- [ ] **Step 2:** `npx vitest run src/ui/__tests__/board.test.jsx` → FAIL
- [ ] **Step 3: 구현.** 말 픽셀 3 → 6(78단위), 고리 r 46, 업은 개수 배지와 글자를 같은 비율로 키운다. 도착 칸 원 r 46. `hit` circle은 투명(`fill: transparent`)하고 말과 도착 칸 묶음 안 맨 위에 둔다. svg는 `overflow: visible`. 완주 대기 글자는 x 640, y 545.
- [ ] **Step 4:** `npx vitest run` → 전부 PASS
- [ ] **Step 5:** 커밋 `윷판을 꽉 차게, 말과 누르는 영역을 크게`

### Task 3: 출발 대기, 완주 자리, 플레이어 바

**Files:** Create `src/ui/HomeDock.jsx`, `FinishSpot.jsx`, `PlayerBar.jsx`; Test `src/ui/__tests__/gameParts.test.jsx`

**Interfaces — Produces:**
- `<HomeDock state clickablePieceIds selectedPieceId onPieceClick(id) size />` — 지금 차례인 사람의 출발 전 말. 상자 전체가 버튼 하나. 부르는 id는 클릭 가능한 출발 전 말(대표).
- `<FinishSpot target onClick(key) />` — `target`은 targets의 완주 항목 또는 없음(없으면 아무것도 그리지 않음).
- `<PlayerBar state seats mySeat />`

- [ ] **Step 1: 실패하는 검사 쓰기**
  - `출발 대기는 차례인 사람의 출발 전 말만`: current 1, 1번 사람 말 하나가 판 위 → `piece-icon` 3개
  - `꺼낼 수 있으면 버튼 하나, 아니면 disabled`: 버튼 개수 1, 클릭 불가일 때 `disabled`
  - `출발 전 말이 없으면 빈 자리만`: 말 4개가 판 위 → `piece-icon` 0개, `disabled`
  - `완주 자리는 완주 후보가 있을 때만`: 없으면 `''`, 있으면 `완주`와 결과 이름, `aria-label`이 target.label
  - `플레이어 바는 사람 수만큼 한 칸씩`: 2·3·4명 각각 `class="pl"`로 시작하는 칸 수가 인원과 같음, 현재 차례 칸만 `cur`
  - `완주 수와 상태`: 완주 2, 완주 대기 1, 자리 `away` → `완주 2/4`, `대기 1`, `자동`; `left` → `나감`
  - `컴퓨터는 🤖, 나는 (나)`
- [ ] **Step 2:** `npx vitest run src/ui/__tests__/gameParts.test.jsx` → FAIL
- [ ] **Step 3: 구현.** 대기 글자는 `◀ 출발 대기`, 말 2×2. 완주 수 `완주 n/4`는 줄어들지 않고(`flex: none`) 이름(`.nm`)만 `text-overflow: ellipsis`.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** 커밋 `출발 대기, 완주 자리, 플레이어 바 부품 추가`

### Task 4: 나무판과 조작부

**Files:** Modify `src/ui/matPixels.js`, `src/ui/YutSticks.jsx`; Create `src/ui/ThrowPanel.jsx`; Test `src/ui/__tests__/throwPanel.test.jsx`, `matPixels.test.js`

**Interfaces — Produces:**
- `woodPlatePixels(n = 66)` → `[{ x, y, w, h, c }]` (`matPixels`를 대신한다)
- `<YutSticks ... size />` — `size`(px)면 그 크기의 정사각형, 없으면 지금처럼 너비에 맞춤(`?yut-test` 화면용). 결과 글자는 `resultLabel`이 있을 때 나무판 가운데에 겹친다.
- `<ThrowPanel title seconds auto message pool stage sticksProps matSize buttonHeight onThrow onCancel waitingText />`
  — `stage`: `'throw' | 'pick' | 'target' | 'wait'`

- [ ] **Step 1: 실패하는 검사 쓰기**
  - `나무판은 동그랗다`: 네 모서리 칸에는 픽셀이 없고 가운데에는 있다, 모든 칸이 0~n 안
  - `stage마다 버튼 자리가 하나`: throw → `윷 던지기` 버튼, pick → `움직일 말을 고르세요`, target → `다른 말 고르기` 버튼, wait → waitingText
  - `게이지 자리는 늘 있다`: 네 stage 모두 `gauge-space` 1개
  - `모인 결과는 한 줄`: pool 5개 → `chip` 5개, 감싼 요소에 `many` (4개 이상일 때), pool 1개면 `many` 없음
  - `안내 문구와 자동 진행`: message, auto → 둘 다 나무판을 감싼 `plate` 안에 있다
- [ ] **Step 2:** `npx vitest run src/ui/__tests__/throwPanel.test.jsx src/ui/__tests__/matPixels.test.js` → FAIL
- [ ] **Step 3: 구현.** 나무판 그림 좌표 200×200, 가락 30×120, 사이 8. 던지기 시작 자리는 판 가운데 아래. 낙으로 나간 가락은 x 190, y 60에 28도 기울여 판 밖에 보이게. `many`는 글자 13px, 간격 3px. 안내 문구는 바뀐 뒤 2초 동안만 보인다. 자동 진행 표시는 자동인 동안 계속.
- [ ] **Step 4:** `npx vitest run` → 전부 PASS
- [ ] **Step 5:** 커밋 `둥근 나무판과 오른쪽 조작부`

### Task 5: 조립

**Files:** Create `src/ui/useViewport.js`, `src/ui/RotateNotice.jsx`; Modify `src/ui/GameScreen.jsx`, `src/App.css`, `index.html`; Delete `src/ui/HomeTray.jsx`; Test `src/ui/__tests__/viewport.test.js`

**Interfaces:**
- Consumes: Task 1~4의 모든 Produces
- Produces: `needsRotate({ width, height, touch })` → boolean, `useViewport()` → `{ width, height, safe, touch }`

- [ ] **Step 1: 실패하는 검사 쓰기**

```js
test.each([
  [390, 844, true, true], [844, 390, true, false], [768, 1024, true, true],
  [600, 900, false, false], [1366, 768, false, false],
])('%i×%i 터치 %s → 회전 안내 %s', (width, height, touch, expected) => {
  expect(needsRotate({ width, height, touch })).toBe(expected)
})
```

- [ ] **Step 2:** `npx vitest run src/ui/__tests__/viewport.test.js` → FAIL
- [ ] **Step 3: 구현.**
  - `touch`는 `matchMedia('(pointer: coarse)')`. 크기는 `window.innerWidth/innerHeight`(resize, orientationchange에 다시 읽음). 노치는 `env(safe-area-inset-*)`를 padding으로 가진 보이지 않는 요소에서 읽는다. `index.html` viewport에 `viewport-fit=cover`.
  - `GameScreen`의 서버 모습 처리(큐, 굴림)는 그대로 두고 그리는 부분만 `gameLayout` 자리로 바꾼다. 게임 화면은 `position: fixed; inset: 0; overflow: hidden`.
  - `RotateNotice`는 게임 위를 덮는다(게임을 없애지 않는다). 문구: `휴대폰을 가로로 돌려 주세요`, `남은 시간은 계속 흘러요`.
  - 나가기는 지금과 같은 확인 질문을 쓴다.
  - `App.css`에서 안 쓰게 된 `.game` 격자, `.tray`, `.stone`, `.slot`, `.mat-*` 규칙을 지운다. `.slot-row`, `.slots-list`, `.waiting-badge`는 대기실이 쓰므로 남긴다.
- [ ] **Step 4:** `npx vitest run`과 `npm run build` → 모두 성공
- [ ] **Step 5:** 커밋 `게임 화면을 가로 배치로 조립`

### Task 6: 실제 화면 확인

- [ ] **Step 1:** 내 컴퓨터 서버(`yut-server`, `yut-dev`)로 4인전(나 + 컴퓨터 3)을 열고 세 기준 크기에서 확인: `document.documentElement`와 게임 화면에 스크롤 없음, 여섯 영역이 화면 안에 있고 겹치지 않음, 누르는 영역 44px 이상, 콘솔 오류 없음.
- [ ] **Step 2:** 844×390에서 2인전, 3인전, 4인전을 각각 끝까지 진행해 결과 화면을 확인한다.
- [ ] **Step 3:** 390×844(터치)에서 회전 안내 확인, 말을 고른 채 돌렸다 돌아와 그대로인지 확인. 1366×768에서 PC 배치 확인.
- [ ] **Step 4:** `CLAUDE.md`의 "이번 단계에서 만들지 않는 것"에서 `모바일 최적화`를 뺀다. 커밋 `가로 배치 확인, CLAUDE.md 갱신`
- [ ] **Step 5:** 화면 캡처를 사용자에게 보여 주고 1단계 확인을 받는다.
