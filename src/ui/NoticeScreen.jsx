// 가운데에 안내 팻말 하나를 보여 주는 화면 (연결하는 중, 이어하기, 게임 결과 등)
// sub: 작은 글, actions: 아래에 놓을 버튼들 [[글자, 누르면 할 일], ...], children: 글 위에 놓을 그림
import { Fit, Plank, PlankButton } from './Plank.jsx'

export default function NoticeScreen({ text, sub, actions = [], children }) {
  return (
    <Fit>
      {({ L, R, T, B }) => {
        const w = Math.min(460, R - L)
        const actionH = actions.length > 0 ? 72 : 0
        const h = Math.min(children ? 210 : 150, B - T - actionH)
        const left = Math.floor((L + R - w) / 2)
        const top = Math.floor((T + B - h - actionH) / 2)
        const bw = Math.floor((w - 12 * Math.max(0, actions.length - 1)) / Math.max(1, actions.length))
        return (
          <>
            <Plank box={{ left, top, width: w, height: h }} tone="hanji" seed={8} className="notice" role="status">
              {children}
              <h1>{text}</h1>
              {sub && <p>{sub}</p>}
            </Plank>
            {actions.map(([label, onClick], i) => (
              <PlankButton
                key={label}
                box={{ left: left + i * (bw + 12), top: top + h + 12, width: bw, height: 60 }}
                tone={i === 0 ? 'red' : 'night'}
                label={label}
                onClick={onClick}
              />
            ))}
          </>
        )
      }}
    </Fit>
  )
}
