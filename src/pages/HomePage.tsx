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
          <div className="surface topo-soft relative overflow-hidden p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-400">
              <span aria-hidden className="h-[2px] w-4 rounded-full bg-amber-300" />
              세 걸음이면 끝
            </p>
            <h2 className="mt-1.5 text-[19px] font-extrabold tracking-tight">이렇게 써요</h2>

            {/* 세 걸음 — 아이콘 한 줄로 압축해 첫 스크롤을 잡아먹지 않게 합니다 */}
            <ol className="relative mt-4 flex items-start">
              <span
                aria-hidden
                className="absolute left-[17%] right-[17%] top-[18px] border-t-2 border-dashed border-brand-200"
              />
              {[
                ['link', '링크 붙여넣기'],
                ['bookmark', '장소 담기'],
                ['route', '일정 완성'],
              ].map(([icon, title], i) => (
                <li key={title} className="relative flex flex-1 flex-col items-center gap-1.5 text-center">
                  <span className="relative grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-white ring-4 ring-white">
                    <Icon name={icon as 'link'} size={16} strokeWidth={2.2} />
                    <span className="absolute -right-1 -top-1 grid h-[15px] w-[15px] place-items-center rounded-full bg-amber-500 font-display text-[9px] font-extrabold text-white ring-2 ring-white">
                      {i + 1}
                    </span>
                  </span>
                  <p className="text-[12.5px] font-bold leading-snug">{title}</p>
                </li>
              ))}
            </ol>

            <p className="mt-4 text-[12.5px] leading-relaxed text-ink-500">
              유튜브나 블로그 링크를 넣으면 관광공사 공공데이터로 확인된 장소만 골라, 실제 도로 기준
              이동 시간으로 동선을 짜 드려요. 링크가 없다면 탐색에서 바로 담아도 돼요.
            </p>
            <div className="mt-2.5 flex gap-2">
              <Button size="md" variant="soft" onClick={() => analyze(EXAMPLE_LINK)}>
                <Icon name="play" size={13} strokeWidth={2.4} />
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

      {snsContents.length > 0 && (
        <Section
          eyebrow="다시 보기"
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
        <Section
          tone="sand"
          eyebrow="이번 시즌"
          title="지금 열리는 강원도 축제"
          desc="한국관광공사 행사정보에서 진행 중이거나 예정된 행사만 보여드려요."
        >
          <FestivalCarousel festivals={festivals} />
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

      {/* 페이지 끝 — 숲색 띠로 마무리해 스크롤이 어디서 끝나는지 분명히 합니다 */}
      <footer className="relative -mb-[calc(68px+env(safe-area-inset-bottom,0px))] mt-6 overflow-hidden bg-brand-600 px-5 pb-[calc(68px+env(safe-area-inset-bottom,0px)+2.25rem)] pt-9 text-[12px] leading-relaxed text-white/65">
        <div aria-hidden className="topo-light pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative">
          <p className="font-display text-[17px] font-extrabold text-white">강원 플랜잇</p>
          <p className="mt-1 text-[12.5px] text-white/75">영상 속 강원도를, 일정으로.</p>

          <span aria-hidden className="mt-5 block h-px bg-white/15" />

          <p className="mt-4">
            장소·축제 정보 출처: 한국관광공사 국문 관광정보 서비스(TourAPI) · 지도와 길찾기: 카카오
          </p>
          <p className="mt-1 text-white/45">공공데이터를 매일 갱신해 보여드립니다.</p>

          <p className="mt-5 flex gap-4 text-[12.5px] font-semibold text-white">
            <Link to={ROUTES.privacy} className="underline-offset-2 hover:underline">개인정보 처리방침</Link>
            <a href="mailto:wodyd1318@naver.com" className="underline-offset-2 hover:underline">문의</a>
          </p>
        </div>
      </footer>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
