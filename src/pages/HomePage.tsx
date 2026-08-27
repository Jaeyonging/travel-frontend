import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Button, Divider, HScroll, Section } from '@/components/ui'
import { useToast } from '@/components/feedback'
import Icon from '@/components/icon'
import {
  FestivalCarousel,
  HomeHeader,
  LinkInputCard,
  RegionCarousel,
} from '@/features/home'
import { PlaceCard, PlaceDetailSheet } from '@/features/places'
import { SnsContentRow } from '@/features/sns'
import { TripCard } from '@/features/itinerary'
import { useCandidates, useCatalog, useNotifications, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import { approximateDistanceKm } from '@/lib/geo'
import type { Place } from '@/types'

/** 처음 온 사람이 흐름을 바로 체험해 볼 수 있는 실제 공개 영상 (속초·고성 여행) */
const EXAMPLE_LINK = 'https://www.youtube.com/watch?v=CnPG-GrXGzw'

export default function HomePage() {
  const navigate = useNavigate()
  const toast = useToast()

  const { places, regions, festivals, snsContents } = useCatalog()
  const { candidates, isCandidate, toggleCandidate } = useCandidates()
  const { itinerary } = useTrip()
  const { unreadCount } = useNotifications()

  const [detail, setDetail] = useState<Place | null>(null)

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

  const analyze = (url: string) => {
    const target = url.trim()
    if (!target) {
      toast('링크를 붙여넣어 주세요', 'default')
      return
    }
    navigate(ROUTES.extractResult, { state: { url: target } })
  }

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
        onAnalyze={analyze}
        onPasteFallback={() => ''}
        onToast={(message) => toast(message, 'default')}
      />

      {itinerary && (
        <section className="px-5 py-5">
          <TripCard itinerary={itinerary} onOpen={() => navigate(ROUTES.plan(itinerary.id))} />
        </section>
      )}

      <Divider />

      {candidates.length === 0 ? (
        <section className="px-5 py-5">
          <div className="surface p-5">
          <h2 className="text-[16px] font-extrabold tracking-tight">이렇게 써요</h2>
          <ol className="mt-4">
            {[
              ['유튜브 영상이나 블로그 링크를 붙여넣어요', '제목과 본문에 나온 강원도 장소를 찾아내요'],
              ['마음에 드는 장소를 담아요', '관광공사 공공데이터로 확인된 곳만 골라요'],
              ['날짜만 고르면 일정이 완성돼요', '실제 도로 기준 이동 시간으로 동선을 짜요'],
            ].map(([title, desc], i) => (
              <li key={title} className="relative pb-5 pl-11 last:pb-0">
                {i < 2 && <span aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px bg-ink-200" />}
                <span className="absolute left-0 top-0 font-display text-[19px] font-extrabold leading-6 tracking-tight text-amber-600">
                  0{i + 1}
                </span>
                <p className="text-[14px] font-bold leading-6">{title}</p>
                <p className="mt-0.5 text-[12.5px] text-ink-500">{desc}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12px] text-ink-500">링크가 없다면 탐색에서 바로 담을 수도 있어요.</p>
          <div className="mt-2 flex gap-2">
            <Button size="md" variant="outline" onClick={() => analyze(EXAMPLE_LINK)}>
              예시 영상으로 해보기
            </Button>
            <Button size="md" variant="outline" onClick={() => navigate(ROUTES.explore)}>
              탐색하기
            </Button>
          </div>
          </div>
        </section>
      ) : (
        <Section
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

      {snsContents.length > 0 && (
        <Section
          title="최근 분석한 영상"
          desc="다시 열면 영상 속 장소를 그대로 후보함에 담을 수 있어요."
        >
          <div className="space-y-2.5 px-5">
            {snsContents.slice(0, 5).map((content) => (
              <SnsContentRow
                key={content.id}
                content={content}
                onClick={() => analyze(content.url)}
              />
            ))}
          </div>
        </Section>
      )}

      {festivals.length > 0 && (
        <>
          <Divider />

          <Section
            title="지금 열리는 강원도 축제"
            desc="한국관광공사 행사정보에서 진행 중이거나 예정된 행사만 보여드려요."
          >
            <FestivalCarousel festivals={festivals} />
          </Section>
        </>
      )}

      <Section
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

      <footer className="mt-4 border-t border-ink-200 px-5 py-8 text-[11.5px] leading-relaxed text-ink-500">
        <p className="font-display text-[14px] font-extrabold text-ink-700">강원 플랜잇</p>
        <p className="mt-1.5">
          2026 관광데이터 활용 공모전 웹앱 개발 부문 · 한국관광공사 국문관광정보 서비스 OpenAPI /
          카카오 API 활용
        </p>
        <p className="mt-1 text-ink-300">
          장소와 축제 정보는 한국관광공사 공공데이터를 매일 갱신해 보여드립니다.
        </p>
        <p className="mt-4 flex gap-4 text-[12px] font-semibold text-ink-700">
          <Link to={ROUTES.privacy} className="underline-offset-2 hover:underline">개인정보 처리방침</Link>
          <a href="mailto:wodyd1318@naver.com" className="underline-offset-2 hover:underline">문의</a>
        </p>
      </footer>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
