// 화면 쪽 로그인 (카카오·구글, Supabase가 처리)
// - 빌드할 때 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY(공개 키)가 둘 다 있어야 켜진다. 없으면 손님만 된다.
// - 로그인하면 받은 로그인 표(access token)를 서버 인사(hello)에 함께 보내고, 서버가 진짜인지 확인한다.
//   (기록은 서버만 쓴다. 화면에는 공개 키만 들어간다)
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

// 로그인 설정이 다 되어 있는지 (테스트하기 쉽게 env를 받는다)
export function isAuthConfigured(env) {
  return Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
}

export const authEnabled = isAuthConfigured(import.meta.env)
const supabase = authEnabled ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY) : null

// 지금 쓸 수 있는 로그인 표를 로그인 도구(client)에 묻는다.
// 표가 만료됐으면 도구가 새로 받아 준다 (창을 오래 숨겨 두면 자동 갱신이 멈춰서 표가 만료될 수 있다).
// 로그인이 없거나 묻다가 실패하면 null
export async function freshToken(client) {
  try {
    const { data } = await client.auth.getSession()
    return data.session?.access_token ?? null
  } catch {
    return null
  }
}

// 서버에 다시 접속할 때 쓰는 최신 표 (로그인 설정이 없으면 null)
export const getFreshToken = () => (supabase ? freshToken(supabase) : Promise.resolve(null))

// Supabase의 로그인 정보 → 이 게임에 필요한 것만 ({ token, userId } 또는 null)
const toSession = (s) => (s ? { token: s.access_token, userId: s.user.id } : null)

// 로그인 상태 훅
// - session: 로그인했으면 { token, userId }, 아니면 null
// - ready: 저장된 로그인을 다 읽었는지 (읽기 전에는 손님 화면을 잠깐 보여 주지 않으려고)
// - signIn('kakao' | 'google'): 카카오·구글 로그인 화면으로 갔다가 이 페이지로 돌아온다
// - signOut(): 로그아웃
export function useAuth() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(!authEnabled)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(toSession(data.session))
      setReady(true)
    })
    // 로그인, 로그아웃, 로그인 표 새로 받기(약 1시간마다)를 알려 준다
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(toSession(s)))
    return () => data.subscription.unsubscribe()
  }, [])

  const signIn = (provider) =>
    supabase?.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + window.location.pathname },
    })
  const signOut = () => supabase?.auth.signOut()

  return { session, ready, signIn, signOut }
}
