import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { routeDepth } from '@/components/layout/navigation'
import { hasBackClosable } from './useBackToClose'

const EDGE_PX = 28 // 왼쪽 가장자리에서 시작한 터치만
const TRIGGER_PX = 72 // 이만큼 오른쪽으로 끌면 뒤로
const MAX_DRIFT_PX = 48 // 위아래로 이만큼 흐르면 스크롤로 보고 포기

/**
 * 왼쪽 가장자리에서 오른쪽으로 스와이프하면 뒤로 간다 — iOS 앱 전용.
 * WKWebView 의 네이티브 뒤로 제스처는 웹 화면 전체(하단 탭바 포함)를 스냅샷으로 밀어서 탭바까지 같이 움직였다.
 * 앱에서 그 제스처를 끄고(WebViewController) 여기서 받아 라우터로 뒤로 가면, 화면 부분만 page-pop 전환으로 돌아오고 탭바는 그대로다.
 * 탭 화면(깊이 0)에서는 아무 일도 하지 않는다(시트가 열려 있으면 그 시트를 닫는다). 안드로이드는 시스템 뒤로가기 제스처가 이미 같은 결과를 낸다.
 */
export function useEdgeSwipeBack(enabled: boolean) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const pathRef = useRef(pathname)
  pathRef.current = pathname

  useEffect(() => {
    if (!enabled) return
    let startX = -1
    let startY = 0
    let tracking = false
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      tracking = Boolean(t) && t.clientX <= EDGE_PX && (routeDepth(pathRef.current) > 0 || hasBackClosable())
      if (tracking) {
        startX = t.clientX
        startY = t.clientY
      }
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      const t = e.touches[0]
      if (!t) return
      if (Math.abs(t.clientY - startY) > MAX_DRIFT_PX) {
        tracking = false
        return
      }
      if (t.clientX - startX >= TRIGGER_PX) {
        tracking = false
        navigate(-1)
      }
    }
    const onEnd = () => {
      tracking = false
    }
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    document.addEventListener('touchcancel', onEnd, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [enabled, navigate])
}
