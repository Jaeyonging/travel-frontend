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


/** 카카오맵·네이버 지도 장소 링크 — 서버가 페이지에서 장소 이름을 읽지 못해 공유 글을 함께 보내야 한다 */
export function isMapLink(url: string): boolean {
  try {
    return /(^|\.)(map\.kakao\.com|kko\.to|kko\.kakao\.com|map\.naver\.com|place\.naver\.com|naver\.me)$/.test(
      new URL(url).hostname.toLowerCase(),
    )
  } catch {
    return false
  }
}

/**
 * 붙여넣은 글 → 링크와 나머지 글.
 * 지도 앱 '공유' 글("[카카오맵] 장소명 주소 https://kko…")이면 나머지(장소명·주소)를 메모로 쓰도록 note에 담는다.
 */
export function splitLinkInput(text: string): { url: string; note?: string } {
  const url = extractFirstUrl(text)
  if (!url) return { url: text.trim() }
  if (!isMapLink(url)) return { url }
  const rest = text
    .replace(url, ' ')
    .replace(/\[(카카오맵|네이버\s*지도)\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300)
  return rest.length >= 2 ? { url, note: rest } : { url }
}
