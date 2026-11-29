// 화면 로그인 설정(auth.js) 검사: Supabase 주소와 공개 키가 둘 다 있을 때만 로그인이 켜진다
import { test, expect } from 'vitest'
import { isAuthConfigured } from '../auth.js'

test('설정이 없으면 로그인이 꺼진다', () => {
  expect(isAuthConfigured({})).toBe(false)
})

test('주소와 공개 키 중 하나만 있으면 꺼진다', () => {
  expect(isAuthConfigured({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBe(false)
  expect(isAuthConfigured({ VITE_SUPABASE_ANON_KEY: 'key' })).toBe(false)
})

test('둘 다 있으면 켜진다', () => {
  expect(isAuthConfigured({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'key' })).toBe(true)
})

test('freshToken: 로그인 도구에 지금 쓸 수 있는 표를 물어 받는다 (만료됐으면 도구가 새로 받아 준다)', async () => {
  const { freshToken } = await import('../auth.js')
  const client = { auth: { getSession: async () => ({ data: { session: { access_token: 'new' } } }) } }
  expect(await freshToken(client)).toBe('new')
})

test('freshToken: 로그인이 없거나 묻다가 실패하면 null', async () => {
  const { freshToken } = await import('../auth.js')
  expect(await freshToken({ auth: { getSession: async () => ({ data: { session: null } }) } })).toBe(null)
  expect(await freshToken({ auth: { getSession: async () => { throw new Error('네트워크') } } })).toBe(null)
  expect(await freshToken(null)).toBe(null)
})
