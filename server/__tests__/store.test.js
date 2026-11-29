// 저장소(store.js) 검사: 메모리 저장소와 빈 저장소 (실제 Supabase 저장소는 설정 뒤 함께 확인)
import { test, expect } from 'vitest'
import { createMemoryStore, createNullStore, createStoreFromEnv } from '../store.js'

test('메모리 저장소: 표로 계정을 확인하고, 모르는 표는 null', async () => {
  const s = createMemoryStore({ tokens: { t1: 'u1' } })
  expect(s.enabled).toBe(true)
  expect(await s.verifyToken('t1')).toEqual({ userId: 'u1' })
  expect(await s.verifyToken('bad')).toBe(null)
  expect(await s.verifyToken(undefined)).toBe(null)
})

test('메모리 저장소: 결과를 쌓고 승·패를 센다', async () => {
  const s = createMemoryStore()
  await s.addResults('m1', [
    { userId: 'u1', won: true },
    { userId: 'u2', won: false },
  ])
  await s.addResults('m2', [{ userId: 'u1', won: false }])
  expect(await s.getRecords(['u1', 'u2', 'u3'])).toEqual({
    u1: { wins: 1, losses: 1 },
    u2: { wins: 0, losses: 1 },
    u3: { wins: 0, losses: 0 },
  })
})

test('메모리 저장소: 닉네임 저장과 읽기', async () => {
  const s = createMemoryStore()
  expect(await s.getNickname('u1')).toBe(null)
  await s.saveNickname('u1', '연진')
  expect(await s.getNickname('u1')).toBe('연진')
})

test('빈 저장소: 꺼져 있고 표를 받아 주지 않으며, 기록은 모두 0', async () => {
  const s = createNullStore()
  expect(s.enabled).toBe(false)
  expect(await s.verifyToken('t1')).toBe(null)
  await s.addResults('m1', [{ userId: 'u1', won: true }])
  expect(await s.getRecords(['u1'])).toEqual({ u1: { wins: 0, losses: 0 } })
})

test('환경 변수가 없거나 하나만 있으면 빈 저장소', () => {
  expect(createStoreFromEnv({}).enabled).toBe(false)
  expect(createStoreFromEnv({ SUPABASE_URL: 'https://x.supabase.co' }).enabled).toBe(false)
})
