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
