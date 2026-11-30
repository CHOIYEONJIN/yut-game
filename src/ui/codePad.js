// 초대코드 글자판: 게임 안에서 누르는 글자판이라, 화면을 돌려 그려도 폰 키보드가 옆으로 눕지 않는다

// 초대코드에 쓰는 글자 (헷갈리는 O, 0, I, 1은 뺐다. server/rooms.js와 같다)
export const CODE_KEYS = [...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789']
export const CODE_LENGTH = 4

// 지금까지 넣은 글자(code)에 키 하나를 누른 결과
export function pressCode(code, key) {
  if (key === 'Backspace') return code.slice(0, -1)
  const letter = key.toUpperCase()
  return CODE_KEYS.includes(letter) && code.length < CODE_LENGTH ? code + letter : code
}
