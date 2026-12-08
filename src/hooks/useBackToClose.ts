import { useEffect, useRef } from 'react'

/**
 * 뒤로가기로 닫기 — 시트가 열릴 때 방문 기록에 한 칸을 넣어 두고, 뒤로가기(브라우저·안드로이드 시스템 버튼·iOS 가장자리 스와이프)가
 * 그 칸을 빼면 화면을 옮기지 않고 시트만 닫는다. X·바깥·끌어내리기로 닫으면 넣어 둔 칸을 스스로 뺀다.
 * 주소는 그대로고 라우터의 state(idx·key)를 복사해 넣어서 라우터는 같은 화면으로 본다.
 */
const KEY = '__sheets'
const live = new Map<string, () => void>()
let listening = false

function stackOf(state: unknown): string[] {
  const list = (state as Record<string, unknown> | null)?.[KEY]
  return Array.isArray(list) ? (list as string[]) : []
}

/** 뒤로가기로 닫을 시트가 열려 있는지 */
export function hasBackClosable() {
  return live.size > 0
}

function onPopState() {
  const ids = stackOf(window.history.state)
  for (const [id, close] of [...live]) {
    if (ids.includes(id)) continue
    live.delete(id)
    close()
  }
  // 시트 안에서 다른 화면으로 넘어갔다 돌아오면 주인 없는 칸이 남는다 — 한 번 더 뒤로 가서 헛누름을 없앤다
  const top = ids[ids.length - 1]
  if (top && !live.has(top)) window.history.back()
}

export function useBackToClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  /* 닫힌 직후 칸을 빼는 일은 한 박자 미룬다 — '닫고 바로 화면 이동'이면 이동이 먼저 기록돼 건드리지 않고,
     개발 모드(StrictMode)의 이펙트 재실행이면 넣어 둔 칸을 그대로 다시 쓴다 */
  const pending = useRef<{ id: string; timer: number } | null>(null)

  useEffect(() => {
    if (!open) return
    if (!listening) {
      window.addEventListener('popstate', onPopState)
      listening = true
    }
    let id: string
    if (pending.current) {
      clearTimeout(pending.current.timer)
      id = pending.current.id
      pending.current = null
    } else {
      id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
      const state = window.history.state
      window.history.pushState({ ...(state ?? {}), [KEY]: [...stackOf(state), id] }, '')
    }
    live.set(id, () => closeRef.current())

    return () => {
      // 뒤로가기로 닫힌 경우 — 칸은 이미 빠졌다
      if (!live.has(id)) return
      live.delete(id)
      const timer = window.setTimeout(() => {
        pending.current = null
        const ids = stackOf(window.history.state)
        if (ids[ids.length - 1] === id) window.history.back()
      }, 0)
      pending.current = { id, timer }
    }
  }, [open])
}
