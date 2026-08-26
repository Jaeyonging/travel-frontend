/** 외부 원본(관광공사 350KB 등)을 서버 리사이즈 프록시(/img)로 — 모든 사용자가 공유하는 WebP 캐시본 */
const PROXY_HOSTS = new Set(['tong.visitkorea.or.kr', 'i.ytimg.com', 'img.youtube.com'])
export type ThumbWidth = 160 | 320 | 480 | 800

export function thumb(src: string | null | undefined, w: ThumbWidth = 480): string | null {
  if (!src || !/^https?:\/\//.test(src)) return null
  try {
    const u = new URL(src)
    if (!PROXY_HOSTS.has(u.hostname) && !['.pstatic.net', '.kakaocdn.net', '.daumcdn.net'].some((s) => u.hostname.endsWith(s))) return src
    return `/img?u=${encodeURIComponent(src)}&w=${w}`
  } catch {
    return src
  }
}
