// 모든 화면 뒤에 깔리는 배경: 눈 내리는 밤의 한옥 마을
// - 마을 그림(villageArt.js)은 처음 한 번만 그림 한 장(이미지)으로 만들어서 화면에 꽉 차게 늘린다
// - 그 위로 픽셀 눈송이가 천천히 내린다 (움직임 줄이기를 켠 사람에게는 눈이 내리지 않는다)
import { useMemo } from 'react'
import { villagePixels, VILLAGE_W, VILLAGE_H, VILLAGE_COLORS, snowflakes } from './villageArt.js'

// 마을 그림을 이미지 주소(data URL)로 만든다. 그림 그리기를 못 하는 환경이면 null
function makeVillageImage() {
  const canvas = document.createElement('canvas')
  canvas.width = VILLAGE_W
  canvas.height = VILLAGE_H
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return null
  for (const p of villagePixels()) {
    ctx.fillStyle = VILLAGE_COLORS[p.c]
    ctx.fillRect(p.x, p.y, p.w, p.h)
  }
  return canvas.toDataURL()
}

const FLAKES = snowflakes(70)

export default function VillageBackdrop() {
  const image = useMemo(() => makeVillageImage(), [])
  return (
    <div className="village" aria-hidden="true">
      <div className="village-scene" style={image ? { backgroundImage: `url(${image})` } : undefined} />
      <div className="snowfall">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="flake"
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
