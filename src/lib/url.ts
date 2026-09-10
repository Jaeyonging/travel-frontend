/**
 * 문장에서 첫 번째 http(s) 주소를 뽑습니다.
 *
 * 유튜브 앱에서 '공유 > 복사'를 하면 순수 URL 이 아니라
 * "영상 제목 https://youtu.be/xxxx" 처럼 제목이 앞에 붙은 문장이 클립보드에 들어옵니다.
 * 그대로 서버에 보내면 링크로 읽히지 않습니다.
 */
export function extractFirstUrl(text: string | null | undefined): string | null {
  if (!text) return null
  const hit = text.match(/https?:\/\/[^\s<>"']+/)
  if (!hit) return null
  // 문장 끝의 마침표·괄호가 딸려 오는 경우를 잘라 냅니다
  return hit[0].replace(/[.,)\]}]+$/, '')
}

