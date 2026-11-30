// 초대코드에 쓰는 글자 (헷갈리는 O, 0, I, 1은 뺐다. server/rooms.js와 같다)
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 4

// 입력한 글에서 초대코드에 쓰는 글자만 골라 대문자로, 네 글자까지
export function cleanCode(text) {
  return [...text.toUpperCase()].filter((ch) => CODE_CHARS.includes(ch)).slice(0, CODE_LENGTH).join('')
}
