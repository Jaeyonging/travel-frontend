import { useEffect, useRef, useState } from 'react'

/**
 * 화면에 들어올 때 한 번만 true가 되는 훅. 섹션 등장 애니메이션용.
 * IntersectionObserver만 쓰고 scroll 이벤트는 쓰지 않습니다(모바일 성능).
 */
export function useReveal<T extends HTMLElement>(rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin, threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin, shown])

  return { ref, shown }
}
