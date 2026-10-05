import { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '@/components/icon'
import { Badge, Button, Chip } from '@/components/ui'
import { TopBar, ActionBar } from '@/components/layout'
import { ErrorState, LoadingScreen, useToast } from '@/components/feedback'
import { PlaceDetailSheet } from '@/features/places'
import { PlanScopeSheet } from '@/features/itinerary'
import {
  ExtractedPlaceRow,
  SnsSourceCard,
  VerificationSummary,
  YoutubePlayer,
  useSnsAnalysis,
} from '@/features/sns'
import type { YoutubePlayerHandle } from '@/features/sns'
import { placeTitle } from '@/lib/placeName'
import { useCandidates } from '@/store'
import { ROUTES } from '@/app/routes'
import { cn } from '@/lib/cn'
import { formatClock } from '@/lib/format'
import type { Place, Verification } from '@/types'

export default function ExtractResultPage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { url?: string; note?: string } }
  // 앱 푸시(분석 완료)를 누르면 /extract/result?url=… 로 들어온다 — 라우터 state 가 없으니 쿼리에서 받는다
  const [searchParams] = useSearchParams()
  const toast = useToast()

  const { candidateIds, isCandidate, toggleCandidate, addCandidates } = useCandidates()

  const url = state?.url ?? searchParams.get('url') ?? ''
  const note = state?.note
  const analysis = useSnsAnalysis(url, note)
  const [detail, setDetail] = useState<Place | null>(null)
  const [scopeOpen, setScopeOpen] = useState(false)
  const playerRef = useRef<YoutubePlayerHandle>(null)
  const [playSec, setPlaySec] = useState<number | null>(null)
  // 영상이면 기본은 영상에 나오는 순서, 아니면 찾은(확실한) 순서
  const [order, setOrder] = useState<'video' | 'found'>('video')

  const data = analysis.data
  const times = data?.content.mentionTimes
  const timedCount = data && times ? data.places.filter((p) => times[p.id] != null).length : 0
  const isVideo = data?.content.platform === 'youtube'
  // 시각 없는 장소는 뒤로, 원래 순서 유지
  const sortedPlaces = useMemo(() => {
    if (!data) return []
    if (!isVideo || order !== 'video' || !times) return data.places
    const at = (p: Place) => times[p.id] ?? Number.POSITIVE_INFINITY
    return [...data.places].sort((a, b) => at(a) - at(b))
  }, [data, isVideo, order, times])
  const chapters = useMemo(() => {
    const list = data?.content.chapters ?? []
    return list.length >= 2 ? list : []
  }, [data])
  // 재생 위치가 속한 챕터 번호 (챕터가 없으면 -1)
  const chapterIndexAt = (sec: number) => {
    let idx = -1
    chapters.forEach((c, i) => {
      if (c.start <= sec) idx = i
    })
    return idx
  }
  // 지금 재생 위치에 나오는 장소 = 시각이 재생 위치 이하인 것 중 가장 늦은 곳.
  // 챕터가 있으면 같은 챕터 안에서만 (장소 없는 챕터를 보는 중에 앞 챕터 장소가 켜지지 않게)
  const nowPlaying = useMemo(() => {
    if (playSec == null || !data || !times) return null
    const chapterStart = chapters.length ? (chapters[chapterIndexAt(playSec)]?.start ?? 0) : -1
    let best: Place | null = null
    for (const p of data.places) {
      const t = times[p.id]
      if (t == null || t > playSec + 1 || t < chapterStart) continue
      if (!best || t > (times[best.id] ?? -1)) best = p
    }
    return best ? { id: best.id, sec: times[best.id], name: placeTitle(best.name) } : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, playSec, times, chapters])
  // 영상 순서 보기: 챕터별로 묶는다. 시각 없는 장소는 맨 뒤 '영상 속 시각을 모르는 곳'
  const groups = useMemo(() => {
    if (!isVideo || order !== 'video' || !times || !chapters.length) return null
    const out: { key: string; title: string; start: number | null; places: Place[] }[] = []
    const unknown: Place[] = []
    for (const p of sortedPlaces) {
      const t = times[p.id]
      if (t == null) {
        unknown.push(p)
        continue
      }
      const idx = chapterIndexAt(t)
      const c = chapters[idx]
      const key = c ? `c${idx}` : 'c-head'
      let group = out.find((g) => g.key === key)
      if (!group) {
        group = { key, title: c?.title ?? '영상 앞부분', start: c?.start ?? 0, places: [] }
        out.push(group)
      }
      group.places.push(p)
    }
    if (unknown.length) out.push({ key: 'unknown', title: '영상 속 시각을 모르는 곳', start: null, places: unknown })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVideo, order, times, chapters, sortedPlaces])

  if (analysis.isLoading) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBar back transparent />
        <LoadingScreen
          title={
            <>
              영상 속 강원 여행지를
              <br />
              찾고 있어요
            </>
          }
          steps={analysis.steps}
          current={analysis.step}
          extra={
            <div className="text-center">
              <Button variant="outline" size="lg" full onClick={() => navigate(ROUTES.home)}>
                둘러보는 동안 계속 분석할게요
              </Button>
              <p className="mt-2.5 text-[12px] text-ink-500">긴 영상은 1분 넘게 걸릴 수 있어요. 끝나면 알림으로 알려드려요.</p>
            </div>
          }
        />
      </div>
    )
  }

  if (analysis.isError || !analysis.data) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBar title="분석 결과" back />
        <ErrorState
          full
          error={analysis.error}
          onRetry={analysis.retry}
          onSecondary={() => navigate(ROUTES.home)}
          secondaryLabel="홈으로"
        />
      </div>
    )
  }

  const { content, places } = analysis.data
  const notAdded = places.filter((p) => !isCandidate(p.id))
  // 이 분석에서의 확실도 (이름이 똑같으면 확정·비슷하면 유력). 옛 분석엔 없어서 장소 자체의 검증 상태로
  const levelOf = (place: Place): Verification => content.matchLevels?.[place.id] ?? place.verification
  // 시각을 누르면 위 플레이어에서 그 장면부터. 누른 줄이 고정된 플레이어에 가리면 살짝 내려 보이게 한다
  const playAt = (sec: number, row: HTMLElement | null) => {
    playerRef.current?.play(sec)
    window.setTimeout(() => {
      const covered = playerRef.current?.coveredBottom() ?? 0
      const top = row?.getBoundingClientRect().top
      if (top != null && covered && top < covered + 8) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollBy({ top: top - covered - 8, behavior: reduce ? 'auto' : 'smooth' })
      }
    }, 80)
  }
  const mentionOf = (place: Place) => {
    const sec = content.mentionTimes?.[place.id]
    if (sec == null || !isVideo) return undefined
    return { sec, active: nowPlaying?.id === place.id, onPlay: playAt }
  }

  const handleToggle = (place: Place) => {
    const wasSaved = isCandidate(place.id)
    toggleCandidate(place.id)
    toast(wasSaved ? '담은 곳에서 뺐어요' : '담은 곳에 추가했어요', wasSaved ? 'remove' : 'success')
  }

  // 이번에 찾은 장소 외에 후보함에 담아둔 게 더 있는지
  const foundIds = places.map((p) => p.id)
  const otherSavedCount = candidateIds.filter((id) => !foundIds.includes(id)).length

  const goToPlan = (scope: 'found' | 'all') => {
    addCandidates(foundIds)
    navigate(ROUTES.planNew, { state: scope === 'found' ? { placeIds: foundIds } : undefined })
  }

  // 메인 흐름: 찾은 장소를 담고 바로 일정 만들기 (담아둔 곳이 더 있으면 범위만 물어본다)
  const handlePrimary = () => {
    if (otherSavedCount > 0) {
      setScopeOpen(true)
      return
    }
    goToPlan('found')
  }
  const handleSaveOnly = () => {
    if (notAdded.length === 0) {
      navigate(ROUTES.saved)
      return
    }
    addCandidates(foundIds)
    toast(`${notAdded.length}곳을 담았어요`, 'success')
  }

  return (
    <div className="pb-2">
      <TopBar title="분석 결과" back />

      {isVideo ? (
        <YoutubePlayer
          ref={playerRef}
          content={content}
          onTime={setPlaySec}
          nowPlaying={nowPlaying}
        />
      ) : (
        <SnsSourceCard content={content} />
      )}
      {note && (
        <p className="mx-5 -mt-1 mb-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-ink-500">
          <Icon name="bookmark" size={13} className="mt-0.5 shrink-0 text-ink-300" />
          함께 보낸 메모: {note}
        </p>
      )}
      {content.notice && (
        <p className="mx-5 -mt-1 mb-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-amber-700">
          <Icon name="alert" size={13} className="mt-0.5 shrink-0 text-amber-600" />
          {content.notice}
        </p>
      )}
      <VerificationSummary places={places} levelOf={levelOf} />


      {places.length === 0 && (
        <div className="mx-5 mt-4 rounded-2xl bg-amber-50 p-4">
          <p className="text-[13.5px] font-extrabold text-amber-700">영상에서 장소 이름을 찾지 못했어요</p>
          <p className="mt-1 text-[12px] leading-relaxed text-amber-700">
            탐색에서 직접 담거나 다른 영상을 넣어 보세요.
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="md" onClick={() => navigate(ROUTES.explore)}>탐색에서 담기</Button>
            <Button size="md" variant="outline" onClick={() => navigate(ROUTES.home)}>다른 링크</Button>
          </div>
        </div>
      )}

      {isVideo && timedCount >= 2 && (
        <div className="mx-4 mt-4 flex items-center gap-1.5" role="group" aria-label="장소 정렬">
          <Chip size="sm" active={order === 'video'} onClick={() => setOrder('video')}>
            영상 순서
          </Chip>
          <Chip size="sm" active={order === 'found'} onClick={() => setOrder('found')}>
            찾은 순서
          </Chip>
        </div>
      )}

      <ul className={cn('sheet stagger mx-4 divide-y divide-ink-100', isVideo && timedCount >= 2 ? 'mt-2.5' : 'mt-4')}>
        {(groups ?? [{ key: 'all', title: '', start: null, places: sortedPlaces }]).flatMap((group) => [
          ...(groups
            ? [
                <li key={`h-${group.key}`} className="bg-white">
                  {group.start != null ? (
                    <button
                      type="button"
                      onClick={(e) => playAt(group.start ?? 0, e.currentTarget.closest('li'))}
                      className="pressable-sm flex w-full items-center gap-2 px-4 pb-2 pt-3.5 text-left active:bg-ink-50"
                      aria-label={`${formatClock(group.start)} ${group.title} 챕터부터 보기`}
                    >
                      <span className="shrink-0 text-[12px] font-extrabold tabular-nums text-brand-600">
                        {formatClock(group.start)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold text-ink-900">{group.title}</span>
                      <span className="shrink-0 text-[11.5px] font-semibold text-ink-500">{group.places.length}곳</span>
                      <Icon name="play" size={12} strokeWidth={2.4} className="shrink-0 text-brand-500" />
                    </button>
                  ) : (
                    <p className="px-4 pb-2 pt-3.5 text-[13px] font-extrabold text-ink-500">
                      {group.title} <span className="text-[11.5px] font-semibold">{group.places.length}곳</span>
                    </p>
                  )}
                </li>,
              ]
            : []),
          ...group.places.map((place) => (
            <li key={place.id}>
              <ExtractedPlaceRow
                place={place}
                level={levelOf(place)}
                mention={mentionOf(place)}
                saved={isCandidate(place.id)}
                onToggle={() => handleToggle(place)}
                onOpen={() => setDetail(place)}
              />
            </li>
          )),
        ])}
      </ul>

      {/* 근거는 궁금한 사람만 펼쳐 본다 — 기본으로 펼쳐 두니 목록 끝이 설명문으로 끝났다 */}
      <details className="surface group mx-5 mt-4 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13.5px] font-bold text-ink-700 [&::-webkit-details-marker]:hidden">
          <Icon name="search" size={15} className="text-ink-500" />
          <span className="flex-1">어디서 찾았나요?</span>
          <Icon name="chevron-right" size={15} className="text-ink-300 transition-transform group-open:rotate-90" />
        </summary>
        <div className="border-t border-ink-100 p-4">
        <div className="flex flex-wrap gap-1.5">
          {content.signals.map((signal) => (
            <Badge key={signal} className="bg-ink-50 text-ink-700">
              {signal}
            </Badge>
          ))}
        </div>
        {content.signals.includes('한국관광공사 검증') && (
          <p className="mt-2.5 text-[11.5px] text-ink-500">한국관광공사 실시간 확인 · 출처: ⓒ한국관광공사</p>
        )}
        <p className="mt-1 text-[11.5px] text-ink-500">영상·음성 파일은 저장하지 않아요</p>
        </div>
      </details>

      {places.length > 0 && (
        <ActionBar>
          <Button variant="outline" size="lg" className="shrink-0" onClick={handleSaveOnly}>
            {notAdded.length ? '담기만' : '담은 곳'}
          </Button>
          <Button size="lg" full onClick={handlePrimary}>
            이 {places.length}곳으로 일정 만들기
          </Button>
        </ActionBar>
      )}

      <PlanScopeSheet
        open={scopeOpen}
        onClose={() => setScopeOpen(false)}
        foundCount={places.length}
        savedCount={candidateIds.length}
        onPick={(scope) => {
          setScopeOpen(false)
          goToPlan(scope)
        }}
      />

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
