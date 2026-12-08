import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import Photo from '@/components/photo'
import { Button, FestivalTags } from '@/components/ui'
import { TopBar } from '@/components/layout'
import { useAuth } from '@/features/auth'
import { PlaceDetailSheet, SaveButton } from '@/features/places'
import { FestivalDetailSheet, FESTIVAL_SCENES } from '@/features/home'
import { festivalStatus, formatFestivalPeriod } from '@/lib/festival'
import { loadChat, saveChat, type ChatMessage } from '@/features/chat/chatSession'
import { api, ApiError } from '@/lib/api'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { cn } from '@/lib/cn'
import { isAndroidApp } from '@/lib/native'
import { useCandidates, useCatalog } from '@/store'
import { ROUTES } from '@/app/routes'
import type { ChatTurn, Festival, Place } from '@/types'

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
    // 안드로이드 앱은 페이지가 맨 위(scrollY 0)면 아래로 끄는 손짓을 '당겨서 새로고침'으로 가져간다.
    // 이 화면은 페이지가 아니라 대화 목록만 스크롤돼 scrollY 가 늘 0 이라, 지난 대화를 보려고 끌면 새로고침이 걸렸다.
    // 그래서 여기 있는 동안만 페이지를 1px 내려 둔다 (화면은 fixed 라 움직이지 않는다).
    const rest = PIN_PAGE ? 1 : 0
    const spacer = PIN_PAGE ? document.createElement('div') : null
    if (spacer) {
      spacer.style.cssText = 'height:calc(100vh + 2px);pointer-events:none'
      spacer.setAttribute('aria-hidden', 'true')
      document.body.appendChild(spacer)
    }
    const sync = () => {
      if (vv) setHeight(vv.height)
      if ((vv?.offsetTop ?? 0) > 0 || window.scrollY !== rest) window.scrollTo(0, rest)
    }
    sync()
    vv?.addEventListener('resize', sync)
    vv?.addEventListener('scroll', sync)
    if (PIN_PAGE) window.addEventListener('scroll', sync, { passive: true })
    return () => {
      vv?.removeEventListener('resize', sync)
      vv?.removeEventListener('scroll', sync)
      window.removeEventListener('scroll', sync)
      spacer?.remove()
      if (PIN_PAGE) window.scrollTo(0, 0)
    }
  }, [])
  return height
}

/** 안드로이드 앱에서만 — 당겨서 새로고침이 걸리지 않게 페이지를 1px 내려 둔다 (useVisibleHeight) */
const PIN_PAGE = isAndroidApp()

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
  const [festival, setFestival] = useState<{ item: Festival; index: number } | null>(null)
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
        .map((m) => ({
          role: m.role,
          content: m.content,
          ...(m.places?.length ? { placeIds: m.places.map((p) => p.id) } : {}),
          ...(m.festivals?.length ? { festivalIds: m.festivals.map((f) => f.id) } : {}),
        }))
      const res = await api.askChat(token, turns, candidateIds)
      // 카탈로그에 없던 장소도 담기·상세가 되도록 넣어 둔다
      if (res.places.length) addPlaces(res.places)
      setMessages((cur) => [
        ...cur,
        {
          id: newId(), role: 'assistant', content: res.reply, places: res.places,
          ...(res.festivals?.length ? { festivals: res.festivals } : {}),
          ...(res.intros ? { intros: res.intros } : {}),
          ...(res.taste ? { tasteLabels: res.taste.labels } : {}),
        },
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
    <div className={cn('flex flex-col overflow-hidden', PIN_PAGE && 'fixed inset-x-0 top-0 z-10 bg-paper tablet:left-[var(--rail-w)] tablet:mx-auto tablet:max-w-[840px]')} style={{ height }}>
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
                {m.festivals && m.festivals.length > 0 && (
                  <CardRow>
                    {m.festivals.map((f, fi) => {
                      const status = festivalStatus(f)
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFestival({ item: f, index: fi })}
                          className="pressable w-[212px] shrink-0 overflow-hidden rounded-2xl bg-white text-left shadow-card"
                        >
                          <Photo
                            seed={f.id} src={f.image} alt={f.title} width={480}
                            kind={FESTIVAL_SCENES[fi % FESTIVAL_SCENES.length]}
                            className="h-[124px] w-full"
                          >
                            {status && <FestivalTags status={status} onPhoto className="absolute left-2 top-2" />}
                          </Photo>
                          <div className="px-3 pb-3 pt-2.5">
                            <p className="text-[11.5px] font-extrabold tabular-nums text-brand-600">{formatFestivalPeriod(f)}</p>
                            <p className="mt-0.5 line-clamp-1 text-[14.5px] font-bold tracking-tight text-ink-900">{f.title}</p>
                            <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-500">
                              {f.city}
                              {f.place && ` · ${f.place}`}
                            </p>
                            {m.intros?.[f.id] && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-ink-700">{m.intros[f.id]}</p>}
                          </div>
                        </button>
                      )
                    })}
                  </CardRow>
                )}
                {m.places && m.places.length > 0 && (
                  <CardRow>
                    {m.places.map((p) => (
                      // 안에 담기 버튼이 있어 button 중첩을 피한다
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setDetail(p)}
                        onKeyDown={(e) => e.key === 'Enter' && setDetail(p)}
                        className="pressable w-[212px] shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-white text-left shadow-card"
                      >
                        <div className="relative">
                          <Photo
                            seed={p.id} src={p.image} alt={p.name} width={480}
                            kind={sceneOfPlace(p)}
                            className="h-[124px] w-full"
                          />
                          <div className="absolute right-2 top-2">
                            <SaveButton saved={isCandidate(p.id)} onToggle={() => toggleCandidate(p.id)} tone="dark" />
                          </div>
                        </div>
                        <div className="px-3 pb-3 pt-2.5">
                          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-500">
                            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[p.category].dot }} />
                            <span className="truncate">
                              {p.city} · {CATEGORY_META[p.category].label}
                            </span>
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-[14.5px] font-bold tracking-tight text-ink-900">{p.name}</p>
                          {m.intros?.[p.id] && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-ink-700">{m.intros[p.id]}</p>}
                        </div>
                      </div>
                    ))}
                  </CardRow>
                )}
                {/* 추천받은 곳으로 바로 일정 만들기 — 날짜·이동수단만 고르면 된다 */}
                {m.places && m.places.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      addPlaces(m.places!)
                      navigate(ROUTES.planNew, { state: { placeIds: m.places!.map((p) => p.id), subsetLabel: 'AI챗봇이 추천한' } })
                    }}
                    className="pressable mt-2.5 flex h-10 items-center gap-1.5 rounded-full bg-brand-500 px-4 text-[13px] font-extrabold text-white"
                  >
                    <Icon name="route" size={15} strokeWidth={2.2} />
                    이 {m.places.length}곳으로 일정 만들기
                  </button>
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
      <FestivalDetailSheet festival={festival?.item ?? null} sceneIndex={festival?.index} onClose={() => setFestival(null)} />
    </div>
  )
}

/** 답 아래 사진 카드 줄 — 옆으로 넘겨 본다 (대화 좌우 여백 밖까지 흐른다) */
function CardRow({ children }: { children: ReactNode }) {
  return <div className="no-scrollbar -mx-4 mt-2 flex gap-2.5 overflow-x-auto px-4 pb-2">{children}</div>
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
