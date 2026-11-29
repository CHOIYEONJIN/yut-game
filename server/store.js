// 저장소: 로그인 확인, 게임 닉네임, 승·패 기록을 다루는 곳
// 서버(hub.js)는 이 모양의 저장소 하나만 알고, 실제로 어디에 저장하는지는 모른다.
//
// 저장소가 가진 것 (함수는 모두 Promise를 돌려준다)
// - enabled: 로그인·기록이 켜져 있는지
// - verifyToken(token) → { userId } | null : 화면이 보낸 로그인 표가 진짜인지 확인 (가짜·만료면 null)
// - getNickname(userId) → 닉네임 | null
// - saveNickname(userId, nickname)
// - addResults(matchId, [{ userId, won }]) : 한 판의 결과 저장
// - getRecords(userIds) → { [userId]: { wins, losses } } : 기록 없는 사람은 0승 0패
//
// 세 가지 저장소
// - createSupabaseStore: 실제 저장소 (Supabase 로그인 + 데이터베이스)
// - createMemoryStore: 테스트용 (서버 메모리에만 저장)
// - createNullStore: 설정이 없을 때 (로그인·기록이 꺼짐. 게임은 그대로 된다)
import { createClient } from '@supabase/supabase-js'

const zeroRecords = (userIds) => Object.fromEntries(userIds.map((id) => [id, { wins: 0, losses: 0 }]))

// 결과 줄들([{ userId, won }])을 사람별 승·패로 센다
function countRecords(userIds, rows) {
  const records = zeroRecords(userIds)
  for (const row of rows) {
    const r = records[row.userId]
    if (!r) continue
    if (row.won) r.wins++
    else r.losses++
  }
  return records
}

export function createNullStore() {
  return {
    enabled: false,
    verifyToken: async () => null,
    getNickname: async () => null,
    saveNickname: async () => {},
    addResults: async () => {},
    getRecords: async (userIds) => zeroRecords(userIds),
  }
}

// tokens: { 로그인 표: 계정 id } (테스트에서 "진짜" 표를 정해 준다)
export function createMemoryStore({ tokens = {} } = {}) {
  const nicknames = new Map()
  const results = [] // [{ matchId, userId, won }]
  return {
    enabled: true,
    results,
    verifyToken: async (token) => (typeof token === 'string' && tokens[token] ? { userId: tokens[token] } : null),
    getNickname: async (userId) => nicknames.get(userId) ?? null,
    saveNickname: async (userId, nickname) => {
      nicknames.set(userId, nickname)
    },
    addResults: async (matchId, rows) => {
      for (const row of rows) results.push({ matchId, ...row })
    },
    getRecords: async (userIds) => countRecords(userIds, results),
  }
}

// 실제 저장소. 표 구조는 supabase/schema.sql
// serviceKey(비밀 키)는 서버에서만 쓴다. 이 키로는 보안 규칙(RLS)을 넘어 읽고 쓸 수 있다.
export function createSupabaseStore({ url, serviceKey }) {
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  // Supabase가 오류를 알려 주면 던진다 (부르는 쪽에서 잡는다)
  const check = ({ data, error }) => {
    if (error) throw error
    return data
  }
  return {
    enabled: true,
    async verifyToken(token) {
      if (typeof token !== 'string' || token.length === 0) return null
      const { data, error } = await db.auth.getUser(token)
      if (error || !data?.user) {
        // 왜 실패했는지 서버 기록에 남긴다 (표 값은 남기지 않는다). 만료·가짜 표, 잘못된 키 등을 알아보기 위함
        console.error('로그인 확인 실패:', error?.status ?? '', error?.message ?? '사용자 없음')
        return null
      }
      return { userId: data.user.id }
    },
    async getNickname(userId) {
      const rows = check(await db.from('profiles').select('nickname').eq('id', userId).limit(1))
      return rows[0]?.nickname ?? null
    },
    async saveNickname(userId, nickname) {
      check(await db.from('profiles').upsert({ id: userId, nickname }))
    },
    async addResults(matchId, rows) {
      if (rows.length === 0) return
      check(await db.from('game_results').insert(rows.map((r) => ({ user_id: r.userId, won: r.won, match_id: matchId }))))
    },
    async getRecords(userIds) {
      if (userIds.length === 0) return {}
      const rows = check(await db.from('game_results').select('user_id, won').in('user_id', userIds))
      return countRecords(
        userIds,
        rows.map((r) => ({ userId: r.user_id, won: r.won })),
      )
    },
  }
}

// 환경 변수로 저장소 고르기: 주소와 비밀 키가 둘 다 있으면 Supabase, 아니면 빈 저장소
export function createStoreFromEnv(env = process.env) {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    return createSupabaseStore({ url: env.SUPABASE_URL, serviceKey: env.SUPABASE_SERVICE_ROLE_KEY })
  }
  return createNullStore()
}
