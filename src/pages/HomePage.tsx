import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Button, Divider, HScroll, Section } from '@/components/ui'
import { useToast } from '@/components/feedback'
import Icon from '@/components/icon'
import {
  AnalysisResultCard,
  FestivalCarousel,
  FestivalDetailSheet,
  HomeHeader,
  LinkCta,
  LinkInputCard,
  LINK_INPUT_ID,
  RegionCarousel,
  SharedLinkSheet,
  WhyLinkCard,
} from '@/features/home'
import { PlaceCard, PlaceDetailSheet } from '@/features/places'
import { SnsContentRow, useSnsQuota } from '@/features/sns'
import { TripCard } from '@/features/itinerary'
import { useAuth } from '@/features/auth'
import { useCandidates, useCatalog, useNotifications, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import { approximateDistanceKm } from '@/lib/geo'
import { sortByClosingSoon } from '@/lib/festival'
import { extractFirstUrl, splitLinkInput } from '@/lib/url'
import { SHARED_LINK_PARAM, savePendingSharedLink, takePendingSharedLink } from '@/lib/sharedLink'
import type { Festival, Place } from '@/types'

export default function HomePage() {
  const navigate = useNavigate()

  const toast = useToast()

  const { places, regions, festivals, sample, snsContents } = useCatalog()
  const { candidates, isCandidate, toggleCandidate } = useCandidates()
  const { itinerary } = useTrip()
  const { unreadCount } = useNotifications()
  const { isLoggedIn } = useAuth()
  const quota = useSnsQuota()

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
  // 축제 상세 시트 — 카드가 몇 번째였는지도 같이 들고 있어야 사진 없는 축제의 일러스트가 카드와 같아집니다
  const [festivalDetail, setFestivalDetail] = useState<{ festival: Festival; index: number } | null>(null)

  /*
   * 홈에는 곧 끝나는 축제부터 보여줍니다.
   * 시작이 빠른 순으로 두면 이미 몇 달째 열려 있는 상설 행사가 앞을 차지해서,
   * 이번 주말에 갈 수 있는 축제가 캐러셀 끝으로 밀렸습니다.
   */
  const closingSoonFestivals = useMemo(() => sortByClosingSoon(festivals).slice(0, 10), [festivals])

  /*
   * 홈에서 크게 보여줄 분석 결과.
   * 한 번이라도 분석했으면 가장 최근 것, 아직이면 서버가 미리 돌려 둔 예시를 씁니다.
   * 예전엔 분석을 해도 홈에 목록 한 줄만 남아서 이 앱이 뭘 만들어 내는지 안 보였습니다.
   */
  const featured = useMemo(() => {
    const content = snsContents[0] ?? sample
    if (!content) return null
    const found = content.extractedPlaceIds
      .map((id) => places.find((p) => p.id === id))
      .filter((p): p is Place => Boolean(p))
    if (!found.length) return null
    return { content, places: found, example: snsContents.length === 0 }
  }, [snsContents, sample, places])

  /** 아래쪽 배너에서 맨 위 링크 입력창으로 돌려보냅니다 */
  const focusLinkInput = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // 스크롤이 끝난 뒤에 focus 해야 브라우저가 화면을 다시 튕기지 않습니다
    window.setTimeout(() => document.getElementById(LINK_INPUT_ID)?.focus(), 420)
  }

  // 이 기기에서 분석한 영상들에서 나온 장소 (최근 분석 순)
  const trending = useMemo(() => {
    const seen = new Set<string>()
    return snsContents
      .flatMap((c) => c.extractedPlaceIds)
      .filter((id) => (seen.has(id) ? false : seen.add(id)))
      .map((id) => places.find((p) => p.id === id))
      .filter((p): p is Place => Boolean(p))
      .slice(0, 10)
  }, [snsContents, places])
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
  const analyze = (input: string, note?: string) => {
    const { url: target, note: fromShare } = splitLinkInput(input)
    if (!target) {
      toast('링크를 붙여넣어 주세요', 'default')
      return
    }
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
    const counts = new Map<string, number>()
    for (const p of places) counts.set(p.city, (counts.get(p.city) ?? 0) + 1)
    const ranked = [...counts.entries()].sort((a, b) => a[1] - b[1])
    const quiet = ranked.slice(0, Math.ceil(ranked.length / 2)).map(([city]) => city)
    const today = Math.floor(Date.now() / 86400000)
    return quiet
      .map((city) => {
        const list = places.filter(
          (p) =>
            p.city === city &&
            p.image.startsWith('http') &&
            (p.category === 'attraction' || p.category === 'culture') &&
            !/캠핑|카라반|글램핑|야영|코스|구간|\[|주차장|화장실|안내소/.test(p.name),
        )
        return list.length ? list[today % list.length] : null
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
        samples={snsContents}
        initialUrl={prefillUrl}
        quota={quota}
        onBrowse={() => navigate(`${ROUTES.links}?tab=all`)}
        onAnalyze={analyze}
        onPasteFallback={() => ''}
        onToast={(message) => toast(message, 'default')}
      />

      {featured && (
        <AnalysisResultCard
          content={featured.content}
          places={featured.places}
          example={featured.example}
          onOpenContent={() => analyze(featured.content.url)}
          onOpenPlace={setDetail}
          onPrimary={() => analyze(featured.content.url)}
          primaryLabel={featured.example ? '지금 이 영상으로 해보기' : '이 영상 다시 열기'}
        />
      )}

      {itinerary && (
        <section className="px-5 py-5">
          <TripCard itinerary={itinerary} onOpen={() => navigate(ROUTES.plan(itinerary.id))} />
        </section>
      )}

      <Divider />

      {candidates.length === 0 ? (
        <WhyLinkCard onExplore={() => navigate(ROUTES.explore)} />
      ) : (
        <Section
          eyebrow="내 후보함"
          title="담아둔 곳"
          desc={`${candidates.length}곳을 모았어요.${candidates.length >= 2 ? ' 지금 바로 일정을 만들 수 있어요.' : ' 1곳만 더 담으면 일정을 만들 수 있어요.'}`}
          action="전체보기"
          onAction={() => navigate(ROUTES.saved)}
        >
          <HScroll>
            {candidates.slice(0, 8).map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                saved
                onToggle={() => handleToggle(place)}
                onOpen={() => setDetail(place)}
              />
            ))}
          </HScroll>
          {candidates.length >= 2 && (
            <div className="mt-3 px-5">
              <Button size="lg" full onClick={() => navigate(ROUTES.planNew)}>
                <Icon name="sparkle" size={16} strokeWidth={2.2} />
                {candidates.length}곳으로 일정 만들기
              </Button>
            </div>
          )}
        </Section>
      )}

      {trending.length > 0 && (
      <>
      <Divider />

      <Section
        eyebrow="내 기록"
        title="내가 분석한 영상 속 장소"
        desc="이 기기에서 분석한 영상에서 찾은 강원 여행지예요."
        action="더보기"
        onAction={() => navigate(ROUTES.explore)}
      >
        <HScroll>
          {trending.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              saved={isCandidate(place.id)}
              onToggle={() => handleToggle(place)}
              onOpen={() => setDetail(place)}
            />
          ))}
        </HScroll>
      </Section>
      </>
      )}

      {/* 맨 위 카드가 이미 최근 한 건을 크게 보여주고 있어 여기서는 그다음부터 나열합니다 */}
      {snsContents.length > 1 && (
        <Section
          eyebrow="다시 보기"
          title="그 전에 분석한 영상"
          desc="다시 열면 영상 속 장소를 그대로 후보함에 담을 수 있어요."
          action="전체 보기"
          onAction={() => navigate(`${ROUTES.links}?tab=mine`)}
        >
          <div className="space-y-2.5 px-5">
            {snsContents.slice(1, 6).map((content) => (
              <SnsContentRow
                key={content.id}
                content={content}
                onClick={() => analyze(content.url)}
              />
            ))}
          </div>
        </Section>
      )}

      {/*
        * 여기서부터는 링크가 없을 때 쓰는 길입니다.
        * 앞의 안내 없이 축제·권역·추천이 이어지면 홈이 통째로 관광 카탈로그처럼 읽혔습니다.
        * 문장을 그냥 떨어뜨렸더니 앞 카드의 꼬리말처럼 붙어 보여서, 선 위에 앉혀 경계로 만듭니다.
        */}
      <div className="pt-8">
        <Divider label="링크 없이 둘러보기" />
      </div>

      {/* 바로 위 구분선이 이미 경계라 여기에 띠(tone)까지 두면 가로줄이 두 개로 겹쳐 보입니다 */}
      {closingSoonFestivals.length > 0 && (
        <Section
          eyebrow="이번 시즌"
          title="지금 열리는 강원도 축제"
          desc="곧 끝나는 순으로 보여드려요. 한국관광공사 행사정보 기준이에요."
          action="더보기"
          onAction={() => navigate(ROUTES.festivals)}
        >
          <FestivalCarousel
            festivals={closingSoonFestivals}
            onSelect={(festival, index) => setFestivalDetail({ festival, index })}
          />
        </Section>
      )}

      {hiddenGems.length > 0 && (
        <Section
          eyebrow="숨은 명소"
          title="강릉·속초 말고 이런 곳도"
          desc="관광공사에 등록된 장소가 적은, 덜 알려진 시군의 명소예요. 날마다 바뀌어요."
          action="더보기"
          onAction={() => navigate(ROUTES.explore)}
        >
          <HScroll>
            {hiddenGems.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                saved={isCandidate(place.id)}
                onToggle={() => handleToggle(place)}
                onOpen={() => setDetail(place)}
              />
            ))}
          </HScroll>
        </Section>
      )}

      <Section
        tone="forest"
        eyebrow="어디로 갈까"
        title="권역으로 골라보기"
        desc="강원도는 넓어요. 같은 권역 안에서 고르면 이동이 편해요."
      >
        <RegionCarousel
          regions={regions}
          places={places}
          onSelect={(regionId) => navigate(ROUTES.explore, { state: { regionId } })}
        />
      </Section>

      {recommended.length > 0 && (
      <Section
        eyebrow="추천"
        title={candidates.length ? '담은 곳 근처 장소' : '이런 곳은 어때요?'}
        desc={candidates.length ? '담은 장소에서 10km 안에 있는 공공데이터 장소예요.' : '한국관광공사 공공데이터의 강원도 명소예요.'}
        action="더보기"
        onAction={() => navigate(ROUTES.explore)}
      >
        <HScroll>
          {recommended.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              saved={isCandidate(place.id)}
              onToggle={() => handleToggle(place)}
              onOpen={() => setDetail(place)}
            />
          ))}
        </HScroll>
      </Section>
      )}

      <LinkCta onFocusInput={focusLinkInput} />

      {/* 페이지 끝 — 숲색 띠로 마무리해 스크롤이 어디서 끝나는지 분명히 합니다 */}
      <footer className="relative -mb-[calc(var(--tab-h)+env(safe-area-inset-bottom,0px))] mt-6 overflow-hidden bg-brand-600 px-5 pb-[calc(var(--tab-h)+env(safe-area-inset-bottom,0px)+2.25rem)] pt-9 text-[12px] leading-relaxed text-white/65">
        <div className="relative">
          <p className="text-[17px] font-extrabold tracking-tight text-white">강원 플랜잇</p>
          <p className="mt-1 text-[12.5px] text-white/75">영상 속 강원도를, 일정으로.</p>

          <span aria-hidden className="mt-5 block h-px bg-white/15" />

          <p className="mt-4">
            장소·축제 정보 출처: 한국관광공사 국문 관광정보 서비스(TourAPI) · 지도와 길찾기: 카카오
          </p>
          <p className="mt-1 text-white/45">공공데이터를 매일 갱신해 보여드립니다.</p>

          <p className="mt-5 flex gap-4 text-[12.5px] font-semibold text-white">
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
