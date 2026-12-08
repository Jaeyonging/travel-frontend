import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Button, HScroll, Section } from '@/components/ui'
import { useToast } from '@/components/feedback'
import Icon, { type IconName } from '@/components/icon'
import Photo from '@/components/photo'
import {
  AnalysisResultCard,
  FestivalCarousel,
  FestivalDetailSheet,
  HomeHeader,
  LinkInputCard,
  RegionCarousel,
  SharedLinkSheet,
} from '@/features/home'
import { PlaceCard, PlaceDetailSheet } from '@/features/places'
import { TripCard } from '@/features/itinerary'
import { useAuth } from '@/features/auth'
import { localDateString, useCandidates, useCatalog, useNotifications, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import { usePushPrimer } from '@/features/push/PushPrimer'
import { approximateDistanceKm } from '@/lib/geo'
import { sceneOfPlace } from '@/lib/scene'
import { festivalStatus, sortByClosingSoon } from '@/lib/festival'
import { extractFirstUrl, splitLinkInput } from '@/lib/url'
import { SHARED_LINK_PARAM, savePendingSharedLink, takePendingSharedLink } from '@/lib/sharedLink'
import type { Festival, Place, SeasonCollections } from '@/types'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'

/** 홈 바로가기 — 축제·일정 추천·모두가 찾은 링크·반려동물 동반 탐색 */
const SHORTCUTS: { icon: IconName; label: string; to: string; state?: Record<string, unknown> }[] = [
  { icon: 'star', label: '축제', to: ROUTES.festivals },
  { icon: 'route', label: '일정 추천', to: ROUTES.planNew },
  { icon: 'link', label: '모두의 링크', to: `${ROUTES.links}?tab=all` },
  { icon: 'paw', label: '반려동물', to: ROUTES.explore, state: { petOnly: true } },
]

export default function HomePage() {
  const navigate = useNavigate()

  const toast = useToast()
  const { ensurePushPermission } = usePushPrimer()

  const { places, regions, festivals, sample, snsContents, addPlaces, getPlace } = useCatalog()
  const { candidates, isCandidate, toggleCandidate } = useCandidates()
  const { getItinerary, savedTripIds } = useTrip()
  // 다가오는 여행 중 가장 가까운 것 (종료일이 오늘 이후)
  const nextTrip = useMemo(() => {
    const today = localDateString(new Date())
    return savedTripIds
      .map((id) => getItinerary(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t && (t.endDate || t.startDate) >= today))
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
  }, [savedTripIds, getItinerary])
  const { unreadCount } = useNotifications()
  const { isLoggedIn } = useAuth()

  /*
   * 다른 앱의 공유 시트로 들어온 링크 (lib/sharedLink.ts).
   * 안드로이드 앱이 /?shared=<URL> 로 홈을 열면 주소에서 바로 지우고(새로고침·뒤로가기에 다시 뜨지 않게)
   * 시트를 띄운다. 로그인하러 갔다 돌아온 경우는 보관해 둔 링크를 꺼내 이어간다.
   */
  const [params, setParams] = useSearchParams()
  // 공유받은 글 그대로 (지도 공유 글이면 장소명·주소가 함께 있어 분석할 때 메모로 쓴다)
  const [sharedText, setSharedText] = useState<string | null>(null)
  const sharedUrl = sharedText ? extractFirstUrl(sharedText) : null
  const [prefillUrl, setPrefillUrl] = useState('')
  useEffect(() => {
    const raw = params.get(SHARED_LINK_PARAM)
    if (extractFirstUrl(raw)) {
      setSharedText(raw!.trim())
      const next = new URLSearchParams(params)
      next.delete(SHARED_LINK_PARAM)
      setParams(next, { replace: true })
      return
    }
    if (isLoggedIn) {
      const pending = takePendingSharedLink()
      if (pending) setSharedText(pending)
    }
  }, [params, setParams, isLoggedIn])

  const [detail, setDetail] = useState<Place | null>(null)

  // 이번 달에 가기 좋은 곳 (계절 테마). 못 받으면 섹션을 안 보인다
  const [season, setSeason] = useState<SeasonCollections | null>(null)
  const [seasonThemeId, setSeasonThemeId] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    api
      .getSeasonCollections()
      .then((r) => {
        if (!alive || !r.themes.length) return
        addPlaces(r.themes.flatMap((t) => t.places))
        setSeason(r)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
    // addPlaces는 매 렌더 같은 함수라 빼 둔다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const seasonTheme = season?.themes.find((t) => t.id === seasonThemeId) ?? season?.themes[0]
  // 축제 상세 시트 — 카드가 몇 번째였는지도 같이 들고 있어야 사진 없는 축제의 일러스트가 카드와 같아집니다
  const [festivalDetail, setFestivalDetail] = useState<{ festival: Festival; index: number } | null>(null)

  /*
   * 홈에는 곧 끝나는 축제부터 보여줍니다.
   * 시작이 빠른 순으로 두면 이미 몇 달째 열려 있는 상설 행사가 앞을 차지해서,
   * 이번 주말에 갈 수 있는 축제가 캐러셀 끝으로 밀렸습니다.
   */
  const closingSoonFestivals = useMemo(() => sortByClosingSoon(festivals).slice(0, 10), [festivals])
  // 전부 아직 안 열린 축제면 '지금 열리는'이라고 쓰지 않는다
  const hasOpenFestival = useMemo(() => closingSoonFestivals.some((f) => festivalStatus(f)?.state === 'open'), [closingSoonFestivals])

  /*
   * 홈에서 크게 보여줄 분석 결과.
   * 한 번이라도 분석했으면 가장 최근 것, 아직이면 서버가 미리 돌려 둔 예시를 씁니다.
   * 예전엔 분석을 해도 홈에 목록 한 줄만 남아서 이 앱이 뭘 만들어 내는지 안 보였습니다.
   */
  const featured = useMemo(() => {
    const content = snsContents[0] ?? sample
    if (!content) return null
    // 장소는 id 색인(getPlace)으로 찾는다 — 장소마다 5천 곳을 처음부터 훑지 않게
    const found = content.extractedPlaceIds
      .map((id) => getPlace(id))
      .filter((p): p is Place => Boolean(p))
    if (!found.length) return null
    return { content, places: found, example: snsContents.length === 0 }
  }, [snsContents, sample, getPlace])

  // 담은 장소가 있으면 그 주변(10km) 장소를, 없으면 실사진 있는 인기 장소를 추천
  const recommended = useMemo(() => {
    if (candidates.length === 0) return places.slice(0, 8)
    const savedIds = new Set(candidates.map((c) => c.id))
    return places
      .filter((p) => !savedIds.has(p.id) && p.image.startsWith('http'))
      .map((p) => ({ p, d: Math.min(...candidates.map((c) => approximateDistanceKm(c, p))) }))
      .filter(({ d }) => d <= 10)
      .sort((a, b) => a.d - b.d)
      .slice(0, 8)
      .map(({ p }) => p)
  }, [places, candidates])

  // 히어로 표지: 대표 명소 실사진 (설악산 → 경포 → 오대산 순으로 첫 매칭)
  const heroPlace = useMemo(() => {
    for (const kw of ['설악산', '경포', '오대산', '대관령', '속초']) {
      const hit = places.find(
        (p) => p.name.includes(kw) && p.image.startsWith('http') && p.category === 'attraction' && !/코스|구간|\[|주차장/.test(p.name),
      )
      if (hit) return hit
    }
    return places.find((p) => p.image.startsWith('http') && p.category === 'attraction')
  }, [places])

  // input은 링크만일 수도, 공유 글 전체일 수도 있다 — 링크만 떼고, 지도 공유 글이면 장소명·주소를 메모로
  const analyze = async (input: string, note?: string) => {
    const { url: target, note: fromShare } = splitLinkInput(input)
    if (!target) {
      toast('링크를 붙여넣어 주세요', 'default')
      return
    }
    // 앱이면 알림 용도를 먼저 보여주고 답을 받은 뒤에 분석을 시작한다 (고민하는 동안은 분석도 로딩 화면도 시작하지 않음).
    // 이미 분석한 링크(예시 카드, 최근 분석 목록)는 결과만 열리므로 안내를 건너뛴다
    const alreadyAnalyzed = snsContents.some((c) => c.url === target) || sample?.url === target
    if (!alreadyAnalyzed) await ensurePushPermission('analysis')
    navigate(ROUTES.extractResult, { state: { url: target, note: note?.trim() || fromShare || undefined } })
  }

  const handleSharedAnalyze = () => {
    if (sharedText) analyze(sharedText)
    setSharedText(null)
  }
  const handleSharedLogin = () => {
    if (sharedText) savePendingSharedLink(sharedText)
    setSharedText(null)
    navigate(ROUTES.my)
  }
  // "나중에": 시트만 닫고 링크(지도 공유 글이면 메모까지)는 입력창에 채워 둔다
  const handleSharedClose = () => {
    if (sharedText) setPrefillUrl(sharedText)
    setSharedText(null)
  }

  /*
   * 숨은 명소 — 등록된 장소가 적은(덜 알려진) 절반의 시군에서 사진 있는 관광지·문화시설을 시군마다 하나씩.
   * 날마다 고르는 장소가 바뀌어 같은 카드만 계속 보이지 않게 합니다.
   * 인기도 데이터는 없어서 '덜 붐빈다'가 아니라 '덜 알려진 시군'이라고만 말합니다.
   */
  const hiddenGems = useMemo(() => {
    // 카탈로그를 한 번만 훑어 시군별 개수와 후보를 같이 모은다 (시군마다 다시 훑지 않는다)
    const counts = new Map<string, number>()
    const picks = new Map<string, Place[]>()
    for (const p of places) {
      counts.set(p.city, (counts.get(p.city) ?? 0) + 1)
      if (
        p.image.startsWith('http') &&
        (p.category === 'attraction' || p.category === 'culture') &&
        !/캠핑|카라반|글램핑|야영|코스|구간|\[|주차장|화장실|안내소/.test(p.name)
      ) {
        const list = picks.get(p.city)
        if (list) list.push(p)
        else picks.set(p.city, [p])
      }
    }
    const ranked = [...counts.entries()].sort((a, b) => a[1] - b[1])
    const quiet = ranked.slice(0, Math.ceil(ranked.length / 2)).map(([city]) => city)
    const today = Math.floor(Date.now() / 86400000)
    return quiet
      .map((city) => {
        const list = picks.get(city)
        return list?.length ? list[today % list.length] : null
      })
      .filter((p): p is Place => Boolean(p))
  }, [places])

  const handleToggle = (place: Place) => {
    const wasSaved = isCandidate(place.id)
    toggleCandidate(place.id)
    toast(wasSaved ? '담은 곳에서 뺐어요' : '담은 곳에 추가했어요', wasSaved ? 'remove' : 'success')
  }

  return (
    <div>
      <HomeHeader
        onSearch={() => navigate(ROUTES.explore)}
        onNotifications={() => navigate(ROUTES.notifications)}
        unreadCount={unreadCount}
      />

      <LinkInputCard
        cover={heroPlace}
        initialUrl={prefillUrl}
        onAnalyze={analyze}
        onPasteFallback={() => ''}
        onToast={(message) => toast(message, 'default')}
      />

      {/* 다음 할 일 — 지금 상태에서 바로 이어갈 한 가지만 크게 */}
      {nextTrip ? (
        <section className="px-4 pt-7">
          <h2 className="px-1 text-[20px] leading-tight text-ink-900">다가오는 여행</h2>
          <div className="mt-3">
            <TripCard itinerary={nextTrip} onOpen={() => navigate(ROUTES.plan(nextTrip.id))} />
          </div>
        </section>
      ) : candidates.length > 0 ? (
        <section className="px-4 pt-7">
          <h2 className="px-1 text-[20px] leading-tight text-ink-900">다음 할 일</h2>
          <div className="surface mt-3 p-4">
            <button type="button" onClick={() => navigate(ROUTES.saved)} className="pressable flex w-full items-center gap-3 text-left">
              <span className="flex shrink-0 -space-x-3">
                {candidates.slice(0, 4).map((place) => (
                  <Photo
                    key={place.id} seed={place.id} src={place.image} width={160} alt="" kind={sceneOfPlace(place)}
                    className="h-12 w-12 overflow-hidden rounded-full ring-[3px] ring-white"
                  />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-extrabold tracking-[-0.03em] text-ink-900">담은 곳 {candidates.length}곳</span>
                <span className="mt-0.5 block truncate text-[12.5px] text-ink-500">
                  {Array.from(new Set(candidates.map((c) => c.city))).slice(0, 3).join(' · ')}
                </span>
              </span>
              <Icon name="chevron-right" size={18} className="shrink-0 text-ink-300" />
            </button>
            {candidates.length >= 2 ? (
              <Button size="lg" full className="mt-3.5" onClick={() => navigate(ROUTES.planNew)}>
                {candidates.length}곳으로 일정 만들기
              </Button>
            ) : (
              <Button variant="soft" size="lg" full className="mt-3.5" onClick={() => navigate(ROUTES.explore)}>
                한 곳 더 담고 일정 만들기
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {/* 바로가기 — 흩어져 있던 입구를 한 줄로 */}
      <nav className="grid grid-cols-4 gap-2 px-4 pt-6" aria-label="바로가기">
        {SHORTCUTS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.to, item.state ? { state: item.state } : undefined)}
            className="pressable flex flex-col items-center gap-2 rounded-2xl bg-white py-3.5 shadow-card"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-brand-600">
              <Icon name={item.icon} size={19} strokeWidth={2} />
            </span>
            <span className="text-[12px] font-bold text-ink-900">{item.label}</span>
          </button>
        ))}
      </nav>

      {featured && (
        <AnalysisResultCard
          content={featured.content}
          places={featured.places}
          example={featured.example}
          onOpenContent={() => analyze(featured.content.url)}
          onOpenPlace={setDetail}
          onPrimary={() => (featured.example ? analyze(featured.content.url) : navigate(ROUTES.links))}
          primaryLabel={featured.example ? '지금 이 영상으로 해보기' : '분석한 링크 모두 보기'}
        />
      )}

      {closingSoonFestivals.length > 0 && (
        <Section
          title={hasOpenFestival ? '지금 열리는 축제' : '다가오는 축제'}
          action="더보기"
          onAction={() => navigate(ROUTES.festivals)}
        >
          <FestivalCarousel
            festivals={closingSoonFestivals}
            onSelect={(festival, index) => setFestivalDetail({ festival, index })}
          />
        </Section>
      )}

      {seasonTheme && (
        <Section title={`${season!.season.label}에 가기 좋은 곳`}>
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
            {season!.themes.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSeasonThemeId(t.id)}
                className={cn(
                  'pressable shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold transition-colors',
                  t.id === seasonTheme.id ? 'bg-brand-500 text-white' : 'bg-white text-ink-700 shadow-card',
                )}
              >
                {t.title}
              </button>
            ))}
          </div>
          <HScroll key={seasonTheme.id}>
            {seasonTheme.places.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                saved={isCandidate(place.id)}
                onToggle={handleToggle}
                onOpen={setDetail}
              />
            ))}
          </HScroll>
        </Section>
      )}

      {hiddenGems.length > 0 && (
        <Section
          title="숨은 명소"
          action="더보기"
          onAction={() => navigate(ROUTES.explore)}
        >
          <HScroll>
            {hiddenGems.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                saved={isCandidate(place.id)}
                onToggle={handleToggle}
                onOpen={setDetail}
              />
            ))}
          </HScroll>
        </Section>
      )}

      <Section
        tone="forest"
        title="권역별로 보기"
      >
        <RegionCarousel
          regions={regions}
          places={places}
          onSelect={(regionId) => navigate(ROUTES.explore, { state: { regionId } })}
        />
      </Section>

      {recommended.length > 0 && (
      <Section
        title={candidates.length ? '담은 곳 근처 장소' : '이런 곳은 어때요?'}
        action="더보기"
        onAction={() => navigate(ROUTES.explore)}
      >
        <HScroll>
          {recommended.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              saved={isCandidate(place.id)}
              onToggle={handleToggle}
              onOpen={setDetail}
            />
          ))}
        </HScroll>
      </Section>
      )}

      {/* 페이지 끝 — 굵은 윗선 하나로 마무리합니다 */}
      <footer className="relative -mb-[calc(var(--tab-h)+var(--safe-b))] mt-6 overflow-hidden bg-parchment px-5 pb-[calc(var(--tab-h)+var(--safe-b)+2.25rem)] pt-7 text-[12px] leading-relaxed text-ink-500">
        <div className="relative">
          <p className="text-[16px] font-extrabold tracking-[-0.03em] text-ink-900">강원 플랜잇</p>

          <p className="mt-2">
            장소·축제 정보 출처: ⓒ한국관광공사 · 지도와 길찾기: 카카오
          </p>

          <p className="mt-4 flex gap-4 text-[12.5px] font-semibold text-ink-900">
            <Link to={ROUTES.insights} className="underline-offset-2 hover:underline">여행 인사이트</Link>
            <Link to={ROUTES.privacy} className="underline-offset-2 hover:underline">개인정보 처리방침</Link>
            <a href="mailto:wodyd1318@naver.com" className="underline-offset-2 hover:underline">문의</a>
          </p>
        </div>
      </footer>

      <SharedLinkSheet
        url={sharedUrl}
        isLoggedIn={isLoggedIn}
        onClose={handleSharedClose}
        onAnalyze={handleSharedAnalyze}
        onLogin={handleSharedLogin}
      />
      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
      <FestivalDetailSheet
        festival={festivalDetail?.festival ?? null}
        sceneIndex={festivalDetail?.index ?? 0}
        onClose={() => setFestivalDetail(null)}
      />
    </div>
  )
}
