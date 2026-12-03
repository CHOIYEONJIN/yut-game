# 1단계: 맵 전체화면·방향 + 윷놀이 포탈 연결 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 눈꽃마을 맵이 휴대폰에서 세로 고정 전체화면으로 돌고, 윷놀이 포탈에 들어가면 윷놀이가 가로로 열리고, "마을로" 버튼이나 ✕로 나오면 다시 세로가 된다.

**Architecture:** 두 저장소를 고친다. 윷놀이(`Snowy-NewYear/yut-game`, 이 저장소)는 맵 안(iframe)에서 열렸는지 알아채고, 맵에 `postMessage`로 방향 신호와 나가기 신호를 보낸다. 맵(`Snowy-NewYear/snow-village`)은 빌드 없이 바깥 파일 `fullscreen.js`와 `manifest.webmanifest`를 추가하고, 그 파일이 전체화면·방향 잠금·신호 받기를 맡는다. 맵 원본 코드는 iframe 허용 한 곳과 불러오는 줄만 고친다.

**Tech Stack:** 윷놀이: React 19 + Vite + Vitest. 맵: 빌드 없는 HTML/JS (테스트 도구 없음 → 브라우저에서 직접 확인).

**Spec:** `docs/superpowers/specs/2026-12-03-snow-village-integration-design.md` (5-1, 5-2절)

## Global Constraints

- 코드에 한국어 주석을 단다. 개발자는 코딩 초보다 (CLAUDE.md).
- 신호 모양은 맵의 기존 약속을 따른다: `{ sv: 1, type: ... }`. 방향 신호는 `{ sv: 1, type: 'orient', value: 'landscape' | 'portrait' }`.
- 맵은 바깥 파일로만 기능을 붙인다. 맵 원본(`src/`)을 고칠 때는 `index.html`의 같은 곳도 똑같이 고친다(다시 빌드해도 남게).
- iframe 허용 값은 정확히 `'autoplay; fullscreen'`.
- 맵 manifest의 방향은 `portrait`.
- 윷놀이가 맵 밖(주소로 바로 열기)에서 열리면 지금과 완전히 같게 동작한다.
- 화면을 바꾸기 전에 바뀐 모습을 이미지로 먼저 보여 주고 확인받는다 (사용자 메모: 화면 고치기 전에 이미지 먼저).
- 맵 저장소를 고치기 전에 사용자가 맵 담당에게 알렸는지 확인한다 (설계 3절).
- 보상(`type:'reward'`)은 보내지 않는다.

## Review Focus

1. **다른 사이트에서 온 방향 신호**: 맵은 자기와 같은 주소(origin)에서 온 신호만 따른다. 다른 곳의 `orient` 신호는 무시한다. → Task 3 확인 단계에 포함
2. **✕ 버튼으로 닫기**: 윷놀이가 "나가기" 신호를 보내지 않고 닫혀도(✕) 맵은 세로로 돌아간다. → Task 3 확인 단계에 포함
3. **채팅 입력칸을 처음 누를 때**: 키보드가 떠야 하므로 전체화면으로 바꾸지 않는다. → Task 3 확인 단계에 포함
4. **윷놀이를 주소로 바로 열 때**: 전체화면·가로 잠금이 예전처럼 되고, "마을로" 버튼과 돌려 달라는 안내가 없다. → Task 1, Task 2 테스트에 포함
5. **사용자가 전체화면을 나간 뒤 방향 신호가 올 때**: 방향 잠금이 실패해도 오류 없이 지나간다. → Task 3 확인 단계에 포함

---

## 파일 구조

**윷놀이 (이 저장소)**
- Create `src/net/village.js`: 맵 안인지 알아내기, 맵에 신호 보내기 (화면과 무관한 작은 함수들)
- Create `src/net/__tests__/village.test.js`
- Modify `src/main.jsx`: 맵 안이면 윷놀이 자체 전체화면을 끄고 가로 신호를 보낸다
- Modify `src/ui/EntranceScreen.jsx`, `src/App.jsx`, `src/App.css`: "마을로" 버튼
- Create `src/ui/TurnHint.jsx`: 맵 안 + 세로로 든 폰일 때 "폰을 옆으로 돌려 주세요" 안내
- Modify `src/ui/__tests__/lobby.test.jsx`, Create `src/ui/__tests__/turnHint.test.jsx`

**맵 (`Snowy-NewYear/snow-village`, `C:\Users\yeonj\snow-village`에 내려받아 작업)**
- Create `fullscreen.js`: 첫 누름에 전체화면 + 세로 잠금, 방향 신호 받기, 게임 창이 닫히면 세로로
- Create `manifest.webmanifest`, `app-icon.png`
- Modify `index.html`, `src/tpl_world.html`: `<head>`에 manifest·fullscreen.js 불러오기
- Modify `index.html`, `src/ui_extra.js`: `f.allow='autoplay'` → `f.allow='autoplay; fullscreen'`
- Modify `minigames/games.js`: 윷놀이 등록
- Create `.claude/launch.json`: 확인용 로컬 서버

---

### Task 1: 윷놀이가 맵 안인지 알아채고 신호 보내기

**Files:**
- Create: `src/net/village.js`
- Create: `src/net/__tests__/village.test.js`
- Modify: `src/main.jsx`

**Interfaces:**
- Produces:
  - `isInVillage(win = window): boolean` — `win.parent`가 있고 `win.parent !== win`이면 true. `win.parent`에 접근하다 오류가 나면 true(다른 사이트 안에 있다는 뜻).
  - `sendToVillage(message: object, win = window): void` — `win.parent.postMessage({ sv: 1, ...message }, win.location.origin)`. 맵 안이 아니면 아무것도 안 한다.
  - `exitToVillage(win = window): void` — `sendToVillage({ type: 'exit' }, win)`
  - `askOrientation(value: 'landscape' | 'portrait', win = window): void` — `sendToVillage({ type: 'orient', value }, win)`

- [ ] **Step 1: 실패하는 테스트 쓰기** (`src/net/__tests__/village.test.js`)

```js
import { test, expect, vi } from 'vitest'
import { isInVillage, sendToVillage, exitToVillage, askOrientation } from '../village.js'

const fakeWin = (inside) => {
  const parent = { postMessage: vi.fn() }
  const win = { location: { origin: 'https://snowy-newyear.github.io' } }
  win.parent = inside ? parent : win
  return { win, parent }
}

test('맵 안(iframe)이면 true, 바로 열면 false', () => {
  expect(isInVillage(fakeWin(true).win)).toBe(true)
  expect(isInVillage(fakeWin(false).win)).toBe(false)
})

test('나가기 신호는 sv:1 모양으로 같은 주소에만 보낸다', () => {
  const { win, parent } = fakeWin(true)
  exitToVillage(win)
  expect(parent.postMessage).toHaveBeenCalledWith({ sv: 1, type: 'exit' }, 'https://snowy-newyear.github.io')
})

test('가로 신호', () => {
  const { win, parent } = fakeWin(true)
  askOrientation('landscape', win)
  expect(parent.postMessage).toHaveBeenCalledWith({ sv: 1, type: 'orient', value: 'landscape' }, 'https://snowy-newyear.github.io')
})

test('맵 밖이면 아무 신호도 보내지 않는다', () => {
  const { win } = fakeWin(false)
  win.postMessage = vi.fn()
  sendToVillage({ type: 'exit' }, win)
  expect(win.postMessage).not.toHaveBeenCalled()
})
```

- [ ] **Step 2: 실패 확인** — Run: `npx vitest run src/net/__tests__/village.test.js` / Expected: FAIL (`village.js`가 없음)

- [ ] **Step 3: `src/net/village.js`에 위 네 함수 구현** (한국어 주석)

- [ ] **Step 4: 통과 확인** — Run: `npx vitest run src/net/__tests__/village.test.js` / Expected: 4 passed

- [ ] **Step 5: `src/main.jsx` 고치기**
  - `isInVillage()`이면 `installFullscreen()`을 부르지 않고 `askOrientation('landscape')`를 부른다. 아니면 지금처럼 `installFullscreen()`.
  - 이유를 주석으로: "맵 안의 창은 전체화면·방향을 스스로 못 바꾼다. 맵에게 부탁한다."

- [ ] **Step 6: 전체 테스트** — Run: `npm test` / Expected: 모두 통과

- [ ] **Step 7: 커밋** — `git add src/net/village.js src/net/__tests__/village.test.js src/main.jsx` → `git commit -m "맵 안에서 열리면 맵에 가로 화면을 부탁하고 자체 전체화면은 끔"`

---

### Task 2: "마을로" 버튼과 "폰을 옆으로 돌려 주세요" 안내

**Files:**
- Modify: `src/ui/EntranceScreen.jsx`, `src/App.jsx`, `src/App.css`
- Create: `src/ui/TurnHint.jsx`
- Modify: `src/ui/__tests__/lobby.test.jsx`
- Create: `src/ui/__tests__/turnHint.test.jsx`

**Interfaces:**
- Consumes: `isInVillage()`, `exitToVillage()` (Task 1)
- Produces:
  - `EntranceScreen`에 새 prop `onVillage?: () => void`. 있을 때만 "마을로" 버튼이 보이고, 누르면 `onVillage()`.
  - `TurnHint({ show: boolean })` — `show`가 true면 처음 3초 동안 "폰을 옆으로 돌려 주세요" 안내를 보여 주고 사라진다. `show`가 false면 아무것도 그리지 않는다.
  - `App`에서: `onVillage={isInVillage() ? exitToVillage : undefined}`, `<TurnHint show={isInVillage() && useStage().rotated} />`

- [ ] **Step 1: 화면 모습을 이미지로 먼저 보여 주고 확인받기**
  - 입구 화면(가로) 위에 "마을로" 버튼 위치를 그린 그림 1장: 버튼은 왼쪽 위(이름 팻말 옆이 아닌, 화면 왼쪽 위 구석)에 나무 팻말 느낌의 작은 버튼 `← 마을로`. 로그인 버튼(오른쪽 위)과 겹치지 않게.
  - 세로로 든 폰에서 옆으로 누운 윷판 위에 뜨는 안내 그림 1장: 가운데 반투명 띠에 폰 돌리기 아이콘 + "폰을 옆으로 돌려 주세요".
  - 사용자가 바꾸라고 하면 그림을 고쳐 다시 보여 준다. 확인을 받은 뒤 다음 단계로.

- [ ] **Step 2: 실패하는 테스트 쓰기**
  - `lobby.test.jsx`에 추가:
    - `test('onVillage가 있으면 "마을로" 버튼이 보이고 누르면 부른다')` — `render(<EntranceScreen name="가" onVillage={fn} ... />)`, `getByRole('button', { name: /마을로/ })` 클릭 → `fn` 1번 호출
    - `test('onVillage가 없으면 "마을로" 버튼이 없다')` — `queryByRole('button', { name: /마을로/ })`가 `null`
  - `turnHint.test.jsx`:
    - `test('show면 안내 글이 보이고 3초 뒤 사라진다')` — `vi.useFakeTimers()`, `getByText('폰을 옆으로 돌려 주세요')`, `act(() => vi.advanceTimersByTime(3000))` 뒤 `queryByText(...)`가 `null`
    - `test('show가 아니면 아무것도 없다')`

- [ ] **Step 3: 실패 확인** — Run: `npx vitest run src/ui/__tests__/lobby.test.jsx src/ui/__tests__/turnHint.test.jsx` / Expected: 새 테스트 FAIL

- [ ] **Step 4: 구현**
  - `EntranceScreen` → `Lobby`로 `onVillage`를 넘기고, 확인받은 그림대로 버튼을 그린다. 버튼 자리는 `lobbyLayout`의 기존 상자들과 겹치지 않게 `lobbyLayout.js`에 `village` 상자를 추가한다(왼쪽 위 구석).
  - `TurnHint.jsx`: `useState` + `useEffect`의 3000ms 타이머.
  - `App.jsx`: `EntranceScreen`에 `onVillage`, 화면 맨 위에 `TurnHint`.
  - `App.css`: 버튼과 안내 모양 (스타일 가이드 색: 버튼 바탕 `#f6ecd8`, 테두리 `#d9b873`, 글씨 `#4a2f20`).

- [ ] **Step 5: 통과 확인** — Run: `npm test` / Expected: 모두 통과

- [ ] **Step 6: 브라우저로 확인** — `preview_start`로 윷놀이 개발 서버(`npm run dev`)를 열고, 주소로 바로 열었을 때 "마을로" 버튼이 **없는지** 스크린샷으로 확인

- [ ] **Step 7: 커밋** — `git commit -m "맵 안에서 열린 윷놀이에 마을로 버튼과 폰 돌리기 안내"`

- [ ] **Step 8: 배포** — `git push origin main` 후 GitHub Actions 배포가 성공하는지 확인 (`gh run watch`)

---

### Task 3: 맵 전체화면·세로 잠금·방향 신호 받기 + 윷놀이 등록

**사전 확인:** 사용자에게 "맵 담당에게 알렸는지" 묻고, 알렸다고 하면 진행한다.

**Files (맵 저장소, `C:\Users\yeonj\snow-village`):**
- Create: `fullscreen.js`, `manifest.webmanifest`, `app-icon.png`, `.claude/launch.json`
- Modify: `index.html`(head, iframe allow), `src/tpl_world.html`(head), `src/ui_extra.js`(iframe allow), `minigames/games.js`

**Interfaces:**
- Consumes: 윷놀이가 보내는 `{ sv:1, type:'orient', value }`, `{ sv:1, type:'exit' }` (Task 1). 맵의 게임 창은 `id="mgov"`인 `div`로 `document.body`에 붙었다가 닫힐 때 지워진다(`src/ui_extra.js` `API.open`/`close`).
- Produces (`fullscreen.js`, 일반 스크립트):
  - `window.SVScreen = { tap(target), lock(value), install() }`
  - `tap(target)`: 윷놀이 `src/ui/fullscreen.js`와 같은 규칙(PC 제외, 홈 화면 앱 제외, 최대 3번, 한 번 성공하면 끝)으로 `requestFullscreen({ navigationUI: 'hide' })` 뒤 `lock('portrait')`. 단, 누른 곳이 `input, textarea`이면 아무것도 안 한다(채팅 키보드).
  - `lock(value)`: 전체화면이거나 홈 화면 앱(`display-mode: fullscreen/standalone`)일 때만 `screen.orientation.lock(value)`. 실패는 조용히 무시.
  - `install()`: 클릭(capture)마다 `tap`, `message`에서 `e.origin === location.origin && d.sv === 1 && d.type === 'orient' && (value가 'landscape' 또는 'portrait')`이면 `lock(value)`, `MutationObserver(document.body, { childList: true })`로 `#mgov`가 지워지면 `lock('portrait')`. 파일 끝에서 `SVScreen.install()`.

- [ ] **Step 1: 맵 저장소 내려받기** — Run: `git clone https://github.com/Snowy-NewYear/snow-village.git C:\Users\yeonj\snow-village` / Expected: `index.html`, `minigames/`, `src/`가 보임

- [ ] **Step 2: `fullscreen.js` 만들기** (위 Interfaces 그대로, 한국어 주석)

- [ ] **Step 3: manifest와 아이콘**
  - `manifest.webmanifest`: `{ "name": "눈꽃마을", "short_name": "눈꽃마을", "start_url": "./", "display": "fullscreen", "orientation": "portrait", "background_color": "#3a2f5b", "theme_color": "#3a2f5b", "icons": [{ "src": "app-icon.png", "sizes": "512x512", "type": "image/png" }] }`
  - `app-icon.png`: 512×512. 에셋 압축(`C:\Users\yeonj\OneDrive\문서\카카오톡 받은 파일\snowvillage_assets.zip`)의 토끼 캐릭터 정면 한 프레임을 최근접(nearest)으로 키워 `#fffaf0` 바탕 가운데에 놓는다. 만든 아이콘은 사용자에게 보여 주고 확인받는다.

- [ ] **Step 4: 불러오는 줄 넣기** — `index.html`과 `src/tpl_world.html`의 `</head>` 바로 앞에:
  ```html
  <link rel="manifest" href="manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><script src="fullscreen.js"></script>
  ```

- [ ] **Step 5: iframe 허용** — `index.html`과 `src/ui_extra.js`에서 `f.allow='autoplay'`를 `f.allow='autoplay; fullscreen'`로 (각 파일에 정확히 1곳)

- [ ] **Step 6: 윷놀이 등록** — `minigames/games.js`의 예제 줄 아래에 `MINIGAMES.yut = 'https://snowy-newyear.github.io/yut-game/';` (주석: 윷놀이, 맵 안에서 가로로 열림)

- [ ] **Step 7: 로컬에서 확인**
  - `.claude/launch.json`에 `{ "name": "map", "runtimeExecutable": "python", "runtimeArgs": ["-m", "http.server", "8080"], "port": 8080 }` 를 넣고 `preview_start({ name: "map" })`
  - 콘솔 오류 없음 (`read_console_messages`)
  - `javascript_tool`로 `screen.orientation.lock`을 기록용 가짜 함수로 바꾸고 `document.fullscreenElement`가 있다고 가정한 상태에서:
    - 같은 주소에서 `window.postMessage({sv:1,type:'orient',value:'landscape'}, location.origin)` → `lock('landscape')` 기록됨
    - 다른 주소에서 온 것처럼 `dispatchEvent(new MessageEvent('message', { data: {sv:1,type:'orient',value:'landscape'}, origin: 'https://evil.example' }))` → 기록 없음 (Review Focus 1)
    - `SnowVillage.open('yut', MINIGAMES.yut)` 뒤 `SnowVillage.close()` → `lock('portrait')` 기록됨 (Review Focus 2)
    - 전체화면이 아닌 상태에서 `orient` 신호 → 오류 없음, 기록 없음 (Review Focus 5)
    - `SVScreen.tap(document.getElementById('chIn'))` → `requestFullscreen`이 불리지 않음 (Review Focus 3)
  - 포탈 창에 윷놀이 입구 화면과 "마을로" 버튼이 보이는 스크린샷. "마을로"를 누르면 창이 닫힘.

- [ ] **Step 8: 커밋·올리기** — `.claude/`는 커밋하지 않는다(`.gitignore`에 추가). `git add fullscreen.js manifest.webmanifest app-icon.png index.html src/tpl_world.html src/ui_extra.js minigames/games.js .gitignore` → `git commit -m "휴대폰 세로 전체화면, 게임별 화면 방향, 윷놀이 포탈 연결"` → `git push origin main`
  - 1~2분 뒤 https://snowy-newyear.github.io/snow-village/ 가 열리고 콘솔 오류가 없는지 확인

---

### Task 4: 실제 휴대폰 확인 (사용자)

- [ ] **Step 1: 사용자에게 안드로이드 확인 부탁** — 맵 주소 열기 → 화면 한 번 누르기(세로 전체화면) → 윷놀이 포탈(연두색) → 가로로 바뀜 → "마을로" → 세로로 돌아옴. ✕ 나가기로도 한 번.
- [ ] **Step 2: 사용자에게 아이폰 확인 부탁** — 윷놀이 포탈에 들어가면 "폰을 옆으로 돌려 주세요"가 뜨고, 폰을 돌리면 윷판이 똑바로 보이는지. "홈 화면에 추가"로 열었을 때 전체화면인지.
- [ ] **Step 3: 결과를 설계 문서 6절 1단계 옆에 "완료(날짜)"로 적고 커밋**
