import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import Photo from '@/components/photo'
import { Button } from '@/components/ui'
import { TopBar } from '@/components/layout'
import { useAuth } from '@/features/auth'
import { PlaceDetailSheet, SaveButton } from '@/features/places'
import { loadChat, saveChat, type ChatMessage } from '@/features/chat/chatSession'
import { api, ApiError } from '@/lib/api'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { cn } from '@/lib/cn'
import { useCandidates, useCatalog } from '@/store'
import { ROUTES } from '@/app/routes'
import type { ChatTurn, Place } from '@/types'

const STARTERS = ['내 취향대로 추천해줘', '담은 곳으로 1박 2일 짜줘', '이번 달 축제 알려줘', '비 오는 날 갈 만한 곳']

/**
 * 지금 실제로 보이는 화면 높이 (키보드가 올라오면 그만큼 줄어든다).
 * 키보드가 뜰 때 브라우저가 입력창을 보여주려고 페이지를 통째로 밀어 올리면 대화가 화면 밖으로 나간다.
 * 그래서 대화 화면을 보이는 높이에 딱 맞추고, 밀려 올라간 페이지는 제자리로 돌려놓는다.
 */
function useVisibleHeight() {
  const [height, setHeight] = useState(() => window.visualViewport?.height ?? window.innerHeight)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const sync = () => {
      setHeight(vv.height)
      if (vv.offsetTop > 0 || window.scrollY > 0) window.scrollTo(0, 0)
    }
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
    }
  }, [])
  return height
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** AI챗봇 — 내 취향과 담은 곳·일정, 우리 장소 데이터로 답한다 */
export default function ChatPage() {
  const navigate = useNavigate()
  const { user, token, isLoggedIn } = useAuth()
  const { candidateIds, isCandidate, toggleCandidate } = useCandidates()
  const { addPlaces } = useCatalog()

  const userId = user?.id ?? ''
  const [messages, setMessages] = useState<ChatMessage[]>(() => (userId ? loadChat(userId) : []))
  const [text, setText] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [detail, setDetail] = useState<Place | null>(null)
  const height = useVisibleHeight()
  // 대화 목록만 따로 스크롤된다 (페이지는 스크롤되지 않는다)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (userId) saveChat(userId, messages)
  }, [userId, messages])

  // 내 질문·기다리는 중·키보드가 올라올 때는 맨 아래로, 답이 오면 그 답의 첫 줄이 보이게 (장소 카드가 길어 끝으로 가면 글이 가려진다)
  const lastRef = useRef<HTMLDivElement>(null)
  const lastRole = messages[messages.length - 1]?.role
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    if (lastRole === 'assistant' && !waiting && lastRef.current) list.scrollTop = lastRef.current.offsetTop - 12
    else list.scrollTop = list.scrollHeight
  }, [messages.length, waiting, lastRole])
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [height])

  const send = async (raw: string) => {
    const question = raw.trim()
    if (!question || waiting || !token) return
    const mine: ChatMessage = { id: newId(), role: 'user', content: question }
    const next = [...messages, mine]
    setMessages(next)
    setText('')
    setWaiting(true)
    try {
      const turns: ChatTurn[] = next
        .filter((m) => !m.failed)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content, ...(m.places?.length ? { placeIds: m.places.map((p) => p.id) } : {}) }))
      const res = await api.askChat(token, turns, candidateIds)
      // 카탈로그에 없던 장소도 담기·상세가 되도록 넣어 둔다
      if (res.places.length) addPlaces(res.places)
      setMessages((cur) => [
        ...cur,
        { id: newId(), role: 'assistant', content: res.reply, places: res.places, ...(res.taste ? { tasteLabels: res.taste.labels } : {}) },
      ])
    } catch (e) {
      const reason = e instanceof ApiError && e.serverMessage ? e.serverMessage : '답을 받지 못했어요. 잠시 후 다시 물어봐 주세요.'
      setMessages((cur) => [...cur, { id: newId(), role: 'assistant', content: reason, failed: true }])
    } finally {
      setWaiting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(text)
  }

  return (
    <div className="flex flex-col overflow-hidden" style={{ height }}>
      <TopBar
        back
        title="AI챗봇"
        right={
          messages.length > 0 && (
            <button type="button" onClick={() => setMessages([])} className="pressable rounded-lg px-2 py-1.5 text-[12.5px] font-bold text-ink-500">
              새 대화
            </button>
          )
        }
      />

      {!isLoggedIn ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Icon name="chat" size={26} strokeWidth={1.9} />
          </span>
          <p className="mt-4 text-[18px] font-extrabold tracking-[-0.03em]">로그인하면 내 취향에 맞춰 답해요</p>
          <Button size="lg" className="mt-5" onClick={() => navigate(ROUTES.my)}>
            로그인하러 가기
          </Button>
        </div>
      ) : (
        <>
          <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
            {/* 대화가 짧을 때는 입력창 바로 위에 붙는다 — 키보드가 올라와도 마지막 말이 보인다 */}
            <div className="flex min-h-full flex-col justify-end gap-3 px-4 py-4">
            <Bubble role="assistant">무엇이든 물어보세요. 담은 곳과 취향을 보고 찾아 드려요.</Bubble>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="pressable rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-brand-700 shadow-card"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={m.id} ref={i === messages.length - 1 ? lastRef : undefined} className="animate-rise-in">
                {m.tasteLabels && m.tasteLabels.length > 0 && (
                  <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-extrabold text-brand-700">
                    <Icon name="sparkle" size={12} strokeWidth={2.2} />
                    내 취향 {m.tasteLabels.join(' · ')} 위주로 찾았어요
                  </p>
                )}
                <Bubble role={m.role} failed={m.failed}>
                  {m.content}
                </Bubble>
                {m.places && m.places.length > 0 && (
                  <ul className="sheet mt-2 divide-y divide-ink-100">
                    {m.places.map((p) => (
                      <li key={p.id}>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setDetail(p)}
                          onKeyDown={(e) => e.key === 'Enter' && setDetail(p)}
                          className="flex cursor-pointer items-center gap-3 px-3 py-2.5 active:bg-ink-50"
                        >
                          <Photo
                            seed={p.id} src={p.image} alt={p.name} width={160}
                            kind={sceneOfPlace(p)}
                            className="h-12 w-12 shrink-0 overflow-hidden rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-[14.5px] font-bold tracking-tight">{p.name}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-500">
                              <span aria-hidden className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: CATEGORY_META[p.category].dot }} />
                              {CATEGORY_META[p.category].label}
                              <span className="text-ink-200">·</span>
                              {p.city}
                            </p>
                          </div>
                          <SaveButton saved={isCandidate(p.id)} onToggle={() => toggleCandidate(p.id)} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {waiting && (
              <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 shadow-card" role="status" aria-label="답을 쓰는 중">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-float rounded-full bg-brand-400" style={{ animationDuration: '1s', animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            )}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-ink-200 bg-white/95 px-4 pt-2.5 backdrop-blur pb-[calc(max(var(--safe-b),0.5rem)+0.625rem)]"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              enterKeyHint="send"
              placeholder="어디로 떠나고 싶으세요?"
              aria-label="AI챗봇에게 물어보기"
              className="h-11 min-w-0 flex-1 rounded-full bg-ink-50 px-4 text-[15px] outline-none placeholder:text-ink-300 focus:ring-2 focus:ring-brand-300"
            />
            <button
              type="submit"
              disabled={!text.trim() || waiting}
              aria-label="보내기"
              className="pressable-sm grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-500 text-white transition-opacity disabled:opacity-40"
            >
              <Icon name="send" size={20} strokeWidth={2.4} />
            </button>
          </form>
        </>
      )}

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function Bubble({ role, failed, children }: { role: 'user' | 'assistant'; failed?: boolean; children: string }) {
  const mine = role === 'user'
  return (
    <div className={cn('flex', mine && 'justify-end')}>
      <p
        className={cn(
          'max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-relaxed',
          mine ? 'rounded-br-md bg-brand-500 text-white' : 'rounded-bl-md bg-white shadow-card',
          failed && 'text-ink-500',
        )}
      >
        {children}
      </p>
    </div>
  )
}
