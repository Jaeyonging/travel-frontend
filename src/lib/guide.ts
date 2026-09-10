/**
 * 사용법 화면을 한 번이라도 봤는지.
 * 처음 온 사람에게만 자동으로 열고, 그다음부터는 MY 에서 직접 찾아 들어오게 합니다.
 */
const KEY = 'gp:guide-seen'

export function hasSeenGuide() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    // 시크릿 모드 등에서 저장소가 막히면 튜토리얼을 반복해서 띄우지 않도록 '봤다'로 칩니다
    return true
  }
}

export function markGuideSeen() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* 저장 못 해도 화면은 그대로 보여줍니다 */
  }
}
