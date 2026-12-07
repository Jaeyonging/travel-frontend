import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/features/auth'
import type { PlaceVisit } from '@/types'

/**
 * 다녀온 곳 기록 — 계정에만 저장한다(로그인해야 쓸 수 있다).
 * 여러 화면(일정·MY)이 같은 목록을 보도록 모듈 하나에 두고 구독한다.
 */
let owner: string | null = null // 이 목록을 받은 토큰
let visits: PlaceVisit[] = []
let loaded = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const snapshot = () => visits

export function useVisits() {
  const { token } = useAuth()
  const list = useSyncExternalStore(subscribe, snapshot)

  useEffect(() => {
    if (!token) {
      owner = null
      visits = []
      loaded = false
      emit()
      return
    }
    if (owner === token && loaded) return
    owner = token
    api
      .getMyVisits(token)
      .then((r) => {
        if (owner !== token) return
        visits = r.visits
        loaded = true
        emit()
      })
      .catch(() => {})
  }, [token])

  const save = useCallback(
    async (body: { placeId: string; visitedOn?: string; rating?: number | null; note?: string; tripId?: string }) => {
      if (!token) return null
      const saved = await api.saveVisit(token, body)
      visits = [saved, ...visits.filter((v) => v.placeId !== saved.placeId)]
      emit()
      return saved
    },
    [token],
  )
  const remove = useCallback(
    async (placeId: string) => {
      if (!token) return
      await api.deleteVisit(token, placeId)
      visits = visits.filter((v) => v.placeId !== placeId)
      emit()
    },
    [token],
  )

  return { enabled: Boolean(token), visits: list, get: (placeId: string) => list.find((v) => v.placeId === placeId), save, remove }
}
