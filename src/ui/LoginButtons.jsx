// 카카오·구글 로그인 버튼 (각 회사 버튼 색을 따른다: 카카오 노랑, 구글 흰색)
export default function LoginButtons({ onSignIn }) {
  return (
    <div className="login-buttons">
      <button type="button" className="login kakao" onClick={() => onSignIn('kakao')}>
        카카오로 로그인
      </button>
      <button type="button" className="login google" onClick={() => onSignIn('google')}>
        구글로 로그인
      </button>
    </div>
  )
}
