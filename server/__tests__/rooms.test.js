// 방(rooms.js) 검사
import { test, expect } from 'vitest'
import { createRooms, CODE_LETTERS } from '../rooms.js'

const p = (id) => ({ playerId: id, name: id })

function setup(random) {
  const started = []
  const rooms = createRooms({ startMatch: (code, seats) => started.push({ code, seats }), random })
  return { rooms, started }
}

// 정해 둔 숫자들을 차례로 돌려주는 랜덤
const sequence = (values) => {
  let i = 0
  return () => values[i++ % values.length]
}

test('초대코드는 정해진 글자 모음의 4글자이고, 이미 있는 코드와 겹치지 않는다', () => {
  expect(CODE_LETTERS).toBe('ABCDEFGHJKLMNPQRSTUVWXYZ23456789')
  // 처음 두 번은 AAAA가 나오고, 그다음 BBBB가 나오는 랜덤
  const b = 1 / 32
  const { rooms } = setup(sequence([0, 0, 0, 0, 0, 0, 0, 0, b, b, b, b]))
  const first = rooms.create(p('a'))
  const second = rooms.create(p('b'))
  expect(first).toBe('AAAA')
  expect(second).toBe('BBBB')
  const { rooms: real } = setup(Math.random)
  for (let i = 0; i < 50; i++) expect(real.create(p(`x${i}`))).toMatch(/^[A-HJ-NP-Z2-9]{4}$/)
})

test('코드로 들어가면 들어온 순서대로 목록에 보인다, 소문자로 입력해도 된다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'))
  expect(rooms.join(code.toLowerCase(), p('b'))).toEqual({ ok: true })
  expect(rooms.view(code)).toEqual({ code, players: ['a', 'b'], hostIndex: 0, started: false, bots: 0, isPublic: false })
  expect(rooms.codeOf('b')).toBe(code)
  expect(rooms.members(code)).toEqual(['a', 'b'])
})

test('없는 코드, 꽉 찬 방, 시작한 방은 이유를 알려 준다', () => {
  const { rooms } = setup()
  expect(rooms.join('ZZZZ', p('a'))).toEqual({ ok: false, error: 'NOT_FOUND' })
  const code = rooms.create(p('a'))
  ;['b', 'c', 'd'].forEach((id) => rooms.join(code, p(id)))
  expect(rooms.join(code, p('e'))).toEqual({ ok: false, error: 'FULL' })
  const code2 = rooms.create(p('f'))
  rooms.join(code2, p('g'))
  rooms.start('f')
  expect(rooms.join(code2, p('h'))).toEqual({ ok: false, error: 'STARTED' })
})

test('방장만, 2명 이상일 때만 시작할 수 있다', () => {
  const { rooms, started } = setup()
  const code = rooms.create(p('a'))
  expect(rooms.start('a')).toBe(false) // 혼자
  rooms.join(code, p('b'))
  expect(rooms.start('b')).toBe(false) // 방장 아님
  expect(rooms.start('a')).toBe(true)
  expect(rooms.start('a')).toBe(false) // 이미 시작
  expect(started).toEqual([
    {
      code,
      seats: [
        { playerId: 'a', name: 'a', kind: 'human' },
        { playerId: 'b', name: 'b', kind: 'human' },
      ],
    },
  ])
  expect(rooms.view(code).started).toBe(true)
  rooms.end(code)
  expect(rooms.view(code)).toBe(null)
  expect(rooms.codeOf('a')).toBe(null)
})

test('시작 전에 방장이 나가면 다음 사람이 방장이 되고, 모두 나가면 방이 사라진다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'))
  rooms.join(code, p('b'))
  rooms.join(code, p('c'))
  expect(rooms.leave('a')).toBe(code)
  expect(rooms.view(code)).toEqual({ code, players: ['b', 'c'], hostIndex: 0, started: false, bots: 0, isPublic: false })
  rooms.leave('b')
  rooms.leave('c')
  expect(rooms.view(code)).toBe(null)
  expect(rooms.join(code, p('d'))).toEqual({ ok: false, error: 'NOT_FOUND' })
})

test('시작한 방의 게임에서 나간 사람도 새 방을 만들고 시작하고 나갈 수 있다', () => {
  const { rooms, started } = setup()
  const x = rooms.create(p('a'))
  rooms.join(x, p('b'))
  rooms.start('a')
  // a가 게임에서 나가고 새 방을 만든다 (x의 게임은 아직 진행 중)
  const y = rooms.create(p('a'))
  rooms.join(y, p('c'))
  expect(rooms.codeOf('a')).toBe(y)
  expect(rooms.start('a')).toBe(true)
  expect(started.at(-1).code).toBe(y)
  const z = rooms.create(p('d'))
  rooms.join(z, p('a'))
  expect(rooms.leave('a')).toBe(z)
  expect(rooms.view(z).players).toEqual(['d'])
})

// ---------- 방장이 빈자리에 컴퓨터 넣기 ----------
test('방장만 컴퓨터를 넣고 뺄 수 있고, 사람과 컴퓨터를 합쳐 4자리까지다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'))
  rooms.join(code, p('b'))
  expect(rooms.addBot('b')).toBe(false) // 방장이 아님
  expect(rooms.addBot('a')).toBe(true)
  expect(rooms.addBot('a')).toBe(true)
  expect(rooms.addBot('a')).toBe(false) // 이미 4자리
  expect(rooms.view(code).bots).toBe(2)
  expect(rooms.removeBot('b')).toBe(false)
  expect(rooms.removeBot('a')).toBe(true)
  expect(rooms.view(code).bots).toBe(1)
})

test('컴퓨터가 자리를 채운 방에 사람이 들어오면 컴퓨터 하나가 빠진다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'))
  rooms.addBot('a')
  rooms.addBot('a')
  rooms.addBot('a')
  expect(rooms.join(code, p('b'))).toEqual({ ok: true })
  expect(rooms.view(code).players).toEqual(['a', 'b'])
  expect(rooms.view(code).bots).toBe(2)
})

test('사람 4명이 차면 더 들어올 수 없다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'))
  for (const id of ['b', 'c', 'd']) rooms.join(code, p(id))
  expect(rooms.join(code, p('e'))).toEqual({ ok: false, error: 'FULL' })
})

test('방장 혼자 + 컴퓨터 1명이면 시작할 수 있고, 넣은 컴퓨터만큼만 자리가 생긴다', () => {
  const { rooms, started } = setup()
  rooms.create(p('a'))
  expect(rooms.start('a')).toBe(false) // 혼자는 시작 못 함
  rooms.addBot('a')
  expect(rooms.start('a')).toBe(true)
  expect(started[0].seats.map((s) => [s.name, s.kind])).toEqual([
    ['a', 'human'],
    ['컴퓨터1', 'bot'],
  ])
})

test('사람 2명 + 컴퓨터 1명이면 3명 판으로 시작한다', () => {
  const { rooms, started } = setup()
  const code = rooms.create(p('a'))
  rooms.join(code, p('b'))
  rooms.addBot('a')
  rooms.start('a')
  expect(started[0].seats.map((s) => s.kind)).toEqual(['human', 'human', 'bot'])
})

// ---------- 공개방, 비공개방, 빠른 대전 ----------
const PUBLIC = { isPublic: true }

test('방은 공개라고 분명히 정했을 때만 공개방이고, 두 종류 모두 초대코드가 있다', () => {
  const { rooms } = setup()
  for (const [options, expected] of [[undefined, false], [{}, false], [{ isPublic: 'yes' }, false], [{ isPublic: false }, false], [PUBLIC, true]]) {
    const code = rooms.create(p(`h${Math.random()}`), options)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}$/)
    expect(rooms.view(code).isPublic).toBe(expected)
  }
})

test('초대코드로는 공개방과 비공개방 모두 들어간다', () => {
  const { rooms } = setup()
  const open = rooms.create(p('a'), PUBLIC)
  const secret = rooms.create(p('b'))
  expect(rooms.join(open, p('c'))).toEqual({ ok: true })
  expect(rooms.join(secret, p('d'))).toEqual({ ok: true })
})

test('빠른 대전: 가장 먼저 만들어진 공개방으로 들어간다', () => {
  const { rooms } = setup()
  const first = rooms.create(p('a'), PUBLIC)
  rooms.create(p('b'), PUBLIC)
  expect(rooms.quick(p('c'))).toBe(first)
  expect(rooms.view(first).players).toEqual(['a', 'c'])
})

test('빠른 대전: 비공개방만 있으면 들어가지 않고, 새 공개방을 만들어 누른 사람이 방장이 된다', () => {
  const { rooms } = setup()
  const secret = rooms.create(p('a'))
  const code = rooms.quick(p('b'))
  expect(code).not.toBe(secret)
  expect(rooms.view(code)).toMatchObject({ players: ['b'], hostIndex: 0, isPublic: true })
  expect(rooms.view(secret).players).toEqual(['a'])
  expect(rooms.addBot('b')).toBe(true) // 방장이라 컴퓨터를 넣을 수 있다
})

test('빠른 대전으로 만들어진 방에 다음 사람이 빠른 대전으로 들어온다', () => {
  const { rooms } = setup()
  const code = rooms.quick(p('a'))
  expect(rooms.quick(p('b'))).toBe(code)
})

test('빠른 대전: 시작한 방과 사람이 꽉 찬 방은 건너뛴다', () => {
  const { rooms } = setup()
  const started = rooms.create(p('a'), PUBLIC)
  rooms.addBot('a')
  rooms.start('a')
  const full = rooms.create(p('b'), PUBLIC)
  for (const id of ['c', 'd', 'e']) rooms.join(full, p(id))
  const open = rooms.create(p('f'), PUBLIC)
  expect([started, full]).not.toContain(rooms.quick(p('g')))
  expect(rooms.view(open).players).toEqual(['f', 'g'])
})

test('빠른 대전: 컴퓨터로 다 찬 공개방이면 컴퓨터가 하나 빠지고 들어간다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'), PUBLIC)
  for (let i = 0; i < 3; i++) rooms.addBot('a')
  expect(rooms.quick(p('b'))).toBe(code)
  expect(rooms.view(code)).toMatchObject({ players: ['a', 'b'], bots: 2 })
})

test('공개방의 방장이 나가면 다음 사람이 방장이고, 여전히 빠른 대전으로 들어올 수 있다', () => {
  const { rooms } = setup()
  const code = rooms.create(p('a'), PUBLIC)
  rooms.join(code, p('b'))
  rooms.leave('a')
  expect(rooms.quick(p('c'))).toBe(code)
  expect(rooms.addBot('b')).toBe(true)
})
