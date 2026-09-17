/**
 * 다른 앱의 "공유" 시트에서 강원 플랜잇으로 링크를 보냈을 때의 진입 계약.
 *
 * 안드로이드 앱(Travelkangwon/MainActivity.kt)은 ACTION_SEND 텍스트에서, iOS 앱(kangwonPlan/ShareExtension)은
 * 공유 확장에서 URL을 뽑아 홈을 `/?shared=<URL>` 로 연다. 홈은 이 파라미터를 읽어 "이 링크로 바로 찾을까요?" 시트를 띄운다.
 *
 * 로그인하지 않은 사용자가 "로그인하고 계속"을 고르면 링크를 sessionStorage에 잠시 두고 MY로 보낸다.
 * 로그인이 끝나면 MyPage가 홈으로 돌려보내고, 홈이 보관한 링크를 꺼내 같은 시트를 다시 띄운다.
 * (카카오 로그인은 리다이렉트를 거치지만 같은 탭이라 sessionStorage가 유지된다)
 */
export const SHARED_LINK_PARAM = 'shared'
const PENDING_KEY = 'gp:pending-shared-link'

export function savePendingSharedLink(url: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, url)
  } catch {
    /* 사생활 보호 모드 등 — 이어가기만 못 할 뿐 공유 진입 자체는 동작한다 */
  }
}

/** 보관한 링크가 있는지만 본다 (MyPage가 로그인 직후 홈으로 돌려보낼지 판단) */
export function hasPendingSharedLink(): boolean {
  try {
    return Boolean(sessionStorage.getItem(PENDING_KEY))
  } catch {
    return false
  }
}

/** 보관한 링크를 꺼내면서 지운다 */
export function takePendingSharedLink(): string | null {
  try {
    const url = sessionStorage.getItem(PENDING_KEY)
    if (url) sessionStorage.removeItem(PENDING_KEY)
    return url
  } catch {
    return null
  }
}
