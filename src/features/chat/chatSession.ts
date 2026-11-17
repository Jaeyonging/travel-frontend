import type { Festival, Place } from '@/types'

/** 화면에 보이는 대화 한 줄 */
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** 답에 딸린 장소 카드 */
  places?: Place[]
  /** 답에 딸린 축제 카드 */
  festivals?: Festival[]
  /** 카드의 한 줄 소개 (장소·축제 id → 글) */
  intros?: Record<string, string>
  /** 내 취향 위주로 찾았을 때 — 어떤 취향인지 */
  tasteLabels?: string[]
  /** 답을 못 받은 안내 줄 (다음 질문에 서버로 보내지 않는다) */
  failed?: boolean
}

const KEY = 'gp:chat'

/**
 * 대화는 서버에 저장하지 않고 이 탭(sessionStorage)에만 둔다.
 * 장소 상세를 보고 돌아와도 이어지고, 계정이 바뀌면 비운다.
 */
export function loadChat(userId: number | string): ChatMessage[] {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || 'null') as { userId: number | string; messages: ChatMessage[] } | null
    return saved && saved.userId === userId && Array.isArray(saved.messages) ? saved.messages : []
  } catch {
    return []
  }
}

export function saveChat(userId: number | string, messages: ChatMessage[]) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ userId, messages: messages.slice(-40) }))
  } catch {
    /* 저장 공간이 없으면 이번 화면에서만 유지 */
  }
}
