// 둥근 나무판(윷을 던지는 자리) 픽셀 그림 만들기
// 진한 테두리 → 나무껍질 → 나이테가 있는 밝은 나무 단면
// 돌려주는 값: [{ x, y, w, h, c }] (칸 단위, c는 CSS 이름. 실제 색은 App.css)
import { makeCanvas, seeded } from './pixelArt.js'

export function woodPlatePixels(n = 66) {
  const c = makeCanvas(n, n)
  const mid = (n - 1) / 2
  const rand = seeded(4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = x - mid
      const dy = y - mid
      const d = Math.hypot(dx, dy)
      if (d > mid) continue // 동그라미 밖
      if (d > mid - 1) c.set(x, y, 'plate-outline')
      else if (d > mid - 3) c.set(x, y, 'plate-bark')
      else if (d > mid - 4) c.set(x, y, 'plate-bark-dark')
      // 나이테: 살짝 일그러진 동그라미가 8칸마다
      else if (Math.floor(d + Math.sin(Math.atan2(dy, dx) * 3)) % 8 === 0) c.set(x, y, 'plate-ring')
      else c.set(x, y, rand() < 0.03 ? 'plate-grain' : 'plate-wood')
    }
  }
  return c.toPixels()
}
