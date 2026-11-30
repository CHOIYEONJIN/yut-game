// 무대(Stage)와 index.html 자동 검사
import { readFileSync } from 'node:fs'
import { test, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Stage from '../Stage.jsx'

afterEach(() => vi.unstubAllGlobals())

test('무대는 화면에 가두는 상자 안에 있다 (화면보다 커도 브라우저가 스스로 축소하지 않게)', () => {
  vi.stubGlobal('window', { innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: true }) })
  vi.stubGlobal('getComputedStyle', () => ({}))
  vi.stubGlobal('document', { body: { append() {} }, createElement: () => ({ style: {}, remove() {} }) })
  const html = renderToStaticMarkup(<Stage><p>안</p></Stage>)
  expect(html.startsWith('<div class="stage-root"><div class="stage" style="width:844px;height:390px;transform:translateX(390px) rotate(90deg)')).toBe(true)
})

test('화면을 자동으로 축소하지 않게 하고, 노치까지 쓴다', () => {
  const html = readFileSync('index.html', 'utf8')
  expect(html).toMatch(/name="viewport"[^>]*minimum-scale=1/)
  expect(html).toMatch(/viewport-fit=cover/)
})

test('홈 화면에 추가했을 때 전체화면·가로로 열리고, 아이콘 파일이 있다', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  expect(manifest).toMatchObject({ display: 'fullscreen', orientation: 'landscape', start_url: './' })
  for (const icon of manifest.icons) expect(readFileSync('public/' + icon.src).length).toBeGreaterThan(100)
})
