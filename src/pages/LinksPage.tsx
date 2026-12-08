import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '@/components/icon'
import { Button, Chip, EmptyState } from '@/components/ui'
import { TripHubTabs } from '@/components/layout'
import { ErrorState } from '@/components/feedback'
import { LinkLibraryRow } from '@/features/sns'
import { useCatalog } from '@/store'
import { api, toApiError, type ApiError } from '@/lib/api'
import { cn } from '@/lib/cn'
import { ROUTES } from '@/app/routes'
import type { SnsLibraryItem, SnsLibraryPage } from '@/types'

type Tab = 'mine' | 'all'

/**
 * 분석한 링크 모아보기.
 * - 내가 분석한: 기기·계정에 남은 내 분석 기록
 * - 모두가 찾은: 다른 사람들이 이미 분석한 링크 (누가 했는지는 없음)
 * 주소 ?tab=all&q=… 로 바로 열 수 있다
 */
export default function LinksPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { snsContents, getPlace } = useCatalog()

  const tab: Tab = params.get('tab') === 'all' || (!params.get('tab') && snsContents.length === 0) ? 'all' : 'mine'
  const q = params.get('q') ?? ''
  const city = params.get('city') ?? ''
  const [query, setQuery] = useState(q)
  useEffect(() => setQuery(q), [q])

  const setParam = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }
  // 입력은 0.3초 멈추면 주소(=검색어)에 반영
  useEffect(() => {
    if (query === q) return
    const t = window.setTimeout(() => setParam({ q: query.trim() }), 300)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  // ---------- 내가 분석한 ----------
  const mineItems: SnsLibraryItem[] = useMemo(
    () =>
      snsContents.map((content) => {
        const places = content.extractedPlaceIds.map((id) => getPlace(id)).filter((p): p is NonNullable<typeof p> => Boolean(p))
        const count = new Map<string, number>()
        for (const p of places) if (p.city) count.set(p.city, (count.get(p.city) ?? 0) + 1)
        return {
          content,
          placeCount: content.extractedPlaceIds.length,
          cities: [...count.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 4),
          placeNames: places.slice(0, 3).map((p) => p.name),
        }
      }),
    [snsContents, getPlace],
  )
  const mineCities = useMemo(() => {
    const count = new Map<string, number>()
    for (const it of mineItems) for (const c of it.cities) count.set(c, (count.get(c) ?? 0) + 1)
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ city: c, count: n }))
  }, [mineItems])
  const mineFiltered = useMemo(() => {
    const needle = q.replace(/\s+/g, '').toLowerCase()
    return mineItems.filter((it) => {
      if (city && !it.cities.includes(city)) return false
      if (!needle) return true
      const hay = [
        it.content.title,
        it.content.channel,
        ...it.content.extractedPlaceIds.map((id) => getPlace(id)?.name ?? ''),
      ]
        .join(' ')
        .replace(/\s+/g, '')
        .toLowerCase()
      return hay.includes(needle)
    })
  }, [mineItems, q, city, getPlace])
  const mineIds = useMemo(() => new Set(snsContents.map((c) => c.id)), [snsContents])

  // ---------- 모두가 찾은 ----------
  const [pages, setPages] = useState<SnsLibraryPage[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  // 다음 쪽 불러오기 실패 — 자동으로 계속 다시 부르지 않고 버튼으로만 다시 시도
  const [moreError, setMoreError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  // 검색어·도시가 바뀐 뒤 늦게 도착한 옛 조건의 다음 쪽은 버린다
  const queryKey = `${q}\n${city}\n${reloadKey}`
  const queryKeyRef = useRef(queryKey)
  queryKeyRef.current = queryKey
  const loadingRef = useRef(false)
  useEffect(() => {
    if (tab !== 'all') return
    const ctrl = new AbortController()
    loadingRef.current = true
    setLoading(true)
    setError(null)
    setMoreError(false)
    setPages([])
    api
      .getSnsLibrary({ q, city }, ctrl.signal)
      .then((page) => setPages([page]))
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(toApiError(e))
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          loadingRef.current = false
          setLoading(false)
        }
      })
    return () => {
      ctrl.abort()
      loadingRef.current = false
    }
  }, [tab, q, city, reloadKey])
  const lastPage = pages[pages.length - 1]
  const loadMore = useCallback(() => {
    if (!lastPage?.hasMore || loadingRef.current) return
    const key = queryKeyRef.current
    loadingRef.current = true
    setLoading(true)
    setMoreError(false)
    api
      .getSnsLibrary({ q, city, page: lastPage.page + 1 })
      .then((page) => {
        // 급하지 않은 갱신으로 — 스크롤 중에 붙으니 터치가 먼저 처리되게
        if (key === queryKeyRef.current) startTransition(() => setPages((prev) => [...prev, page]))
      })
      .catch(() => {
        if (key === queryKeyRef.current) setMoreError(true)
      })
      .finally(() => {
        if (key === queryKeyRef.current) {
          loadingRef.current = false
          setLoading(false)
        }
      })
  }, [lastPage, q, city])

  // 무한 스크롤: 목록 끝 표시가 화면 아래 1000px 안에 들어오면 다음 쪽
  const sentinelRef = useRef<HTMLDivElement>(null)
  const canLoadMore = tab === 'all' && Boolean(lastPage?.hasMore) && !moreError
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !canLoadMore) return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) loadMore()
    }, { rootMargin: '0px 0px 1000px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [canLoadMore, loadMore])
  const allItems = pages.flatMap((p) => p.items)
  const allCities = pages[0]?.cities ?? []

  const items = tab === 'mine' ? mineFiltered : allItems
  const cities = tab === 'mine' ? mineCities : allCities
  const open = useCallback((url: string) => navigate(ROUTES.extractResult, { state: { url } }), [navigate])
  const filtered = Boolean(q || city)

  return (
    <div className="pb-8">
      <TripHubTabs />

      {/* 탭 */}
      <div className="mx-4 mt-1 flex gap-1.5" role="tablist" aria-label="링크 목록">
        <Chip active={tab === 'mine'} onClick={() => setParam({ tab: 'mine', city: '' })}>
          내가 분석한 {snsContents.length > 0 && snsContents.length}
        </Chip>
        <Chip active={tab === 'all'} onClick={() => setParam({ tab: 'all', city: '' })}>
          모두가 찾은
        </Chip>
      </div>

      {/* 검색 */}
      <div className="mx-4 mt-3 flex items-center gap-2.5 rounded-xl bg-white px-3.5 ring-1 ring-inset ring-ink-200 transition focus-within:ring-[1.5px] focus-within:ring-brand-400">
        <Icon name="search" size={17} className="shrink-0 text-ink-300" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="영상 제목, 채널, 장소 이름으로 찾기"
          aria-label="링크 검색"
          enterKeyHint="search"
          className="h-11 w-full bg-transparent text-[15.5px] outline-none placeholder:text-[14px] placeholder:text-ink-300"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="지우기"
            className="pressable-sm shrink-0 rounded-full bg-ink-50 p-1 text-ink-500"
          >
            <Icon name="close" size={13} strokeWidth={2.6} />
          </button>
        )}
      </div>

      {/* 도시 */}
      {cities.length > 1 && (
        <div className="no-scrollbar edge-fade mt-2.5 flex gap-1.5 overflow-x-auto px-4 pb-1">
          <Chip size="sm" active={!city} onClick={() => setParam({ city: '' })}>
            전체
          </Chip>
          {cities.map((c) => (
            <Chip key={c.city} size="sm" active={city === c.city} onClick={() => setParam({ city: city === c.city ? '' : c.city })}>
              {c.city} <span className={cn('font-bold', city === c.city ? 'text-white/80' : 'text-ink-300')}>{c.count}</span>
            </Chip>
          ))}
        </div>
      )}

      {/* 목록 */}
      {tab === 'all' && error && !allItems.length ? (
        <ErrorState error={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : tab === 'all' && loading && !allItems.length ? (
        <ul className="sheet mx-4 mt-3 divide-y divide-ink-100" aria-busy>
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="flex gap-3 px-4 py-3.5">
              <div className="h-[72px] w-[104px] shrink-0 animate-pulse rounded-xl bg-ink-50" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-ink-50" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-ink-50" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-ink-50" />
              </div>
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        filtered ? (
          <EmptyState
            title="찾는 링크가 없어요"
            description={tab === 'mine' ? '모두가 찾은 링크에서도 찾아볼까요?' : '다른 이름이나 도시로 찾아보세요.'}
            action={
              tab === 'mine' ? (
                <Button variant="outline" onClick={() => setParam({ tab: 'all', city: '' })}>
                  모두가 찾은 링크에서 찾기
                </Button>
              ) : (
                <Button variant="outline" onClick={() => { setQuery(''); setParam({ q: '', city: '' }) }}>
                  검색 지우기
                </Button>
              )
            }
          />
        ) : tab === 'mine' ? (
          <EmptyState
            icon="link"
            title="아직 분석한 링크가 없어요"
            description="링크를 넣으면 여기에 모여요"
            action={
              <div className="flex flex-col gap-2">
                <Button onClick={() => navigate(ROUTES.home)}>링크 넣으러 가기</Button>
                <Button variant="outline" onClick={() => setParam({ tab: 'all' })}>
                  모두가 찾은 링크 보기
                </Button>
              </div>
            }
          />
        ) : (
          <EmptyState icon="link" title="아직 분석된 링크가 없어요" description="첫 번째로 링크를 분석해 보세요." />
        )
      ) : (
        <>
          <p className="mx-5 mt-3 text-[12px] font-semibold text-ink-500">
            {tab === 'mine' ? `${items.length}개` : filtered ? '검색 결과' : '최근 순'}
          </p>
          <ul className="sheet stagger mx-4 mt-1.5 divide-y divide-ink-100">
            {items.map((it) => (
              <li key={it.content.id}>
                <LinkLibraryRow
                  content={it.content}
                  placeCount={it.placeCount}
                  cities={it.cities}
                  placeNames={it.placeNames}
                  mine={tab === 'all' && mineIds.has(it.content.id)}
                  onOpen={open}
                />
              </li>
            ))}
          </ul>
          {tab === 'all' && lastPage?.hasMore && (
            <div ref={sentinelRef} className="mx-4 mt-3 flex min-h-[52px] items-center justify-center" aria-live="polite">
              {moreError ? (
                <Button variant="outline" size="lg" full onClick={loadMore}>
                  목록을 더 불러오지 못했어요 · 다시 불러오기
                </Button>
              ) : (
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-500" aria-hidden />
                  더 불러오는 중
                </span>
              )}
            </div>
          )}
          {tab === 'all' && lastPage && !lastPage.hasMore && allItems.length > 8 && (
            <p className="mt-4 text-center text-[12px] text-ink-300">여기까지 {allItems.length}개예요</p>
          )}
        </>
      )}
    </div>
  )
}
