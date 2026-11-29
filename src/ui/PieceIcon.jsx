// 픽셀 그림 말 하나를 작은 그림으로 보여 주는 부품 (대기 공간, 차례 표시, 결과 화면에서 사용)
// - color: 플레이어 색, owner: 플레이어 번호(0~3, 무늬를 고르는 데 씀), size: 화면 크기(px)
import { pieceSprite, MARKS } from './pixelArt.js'

export default function PieceIcon({ color, owner, size = 30 }) {
  const sprite = pieceSprite(color, MARKS[owner] ?? MARKS[0])
  return (
    <svg className="piece-icon pixel" width={size} height={size} viewBox={`0 0 ${sprite.size} ${sprite.size}`} aria-hidden="true">
      {sprite.pixels.map((p, n) => (
        <rect key={n} x={p.x} y={p.y} width={p.w} height={p.h} className={p.c} fill={p.fill} />
      ))}
    </svg>
  )
}
