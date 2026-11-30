// 나무 팻말(그림판과 버튼), 작은 그림, 그리고 화면에 맞춰 키우는 상자
import { useStage } from './Stage.jsx'
import { fitScreen } from './lobbyLayout.js'
import { plankImage, ICONS } from './plankArt.js'

// 로비 계열 화면의 바탕: 자리 계산(fit)을 해서 아이들에게 넘기고, 큰 화면에서는 통째로 키운다
export function Fit({ children }) {
  const fit = fitScreen(useStage())
  return (
    <div className="fit" style={{ width: fit.W, height: fit.H, transform: fit.scale === 1 ? undefined : `scale(${fit.scale})` }}>
      {children(fit)}
    </div>
  )
}

const look = (box, tone, snow, seed) => ({ ...box, backgroundImage: plankImage(box.width, box.height, { tone, snow, seed }) })

// 누를 수 없는 나무판
export function Plank({ box, tone = 'wood', snow = true, seed = 1, className = '', style, children, ...rest }) {
  return (
    <div className={className} data-plank="" style={{ ...look(box, tone, snow, seed), ...style }} {...rest}>
      {children}
    </div>
  )
}

// 팻말 버튼. label: 큰 글자, sub: 작은 글자, icon: 작은 그림 이름
export function PlankButton({ box, tone = 'wood', seed = 1, label, sub, icon, big = false, disabled = false, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      data-plank=""
      className={`plank-button ${tone}${big ? ' big' : ''}`}
      style={look(box, tone, tone !== 'night', seed)}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={Math.round(box.height * 0.4)} />}
      <span className="plank-text">
        <span className="plank-label">{label}</span>
        {sub && <span className="plank-sub">{sub}</span>}
      </span>
    </button>
  )
}

function Icon({ name, size }) {
  return (
    <svg className="plank-icon" width={size} height={size} viewBox="0 0 9 9" aria-hidden="true">
      {ICONS[name].flatMap((row, y) => [...row].map((ch, x) => (ch === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
    </svg>
  )
}

// 초대코드 글자 한 칸씩
export function Tiles({ text, small = false }) {
  return (
    <span className={small ? 'tiles small' : 'tiles'}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="tile">
          {text[i] ?? ''}
        </span>
      ))}
    </span>
  )
}
