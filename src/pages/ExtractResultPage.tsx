import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import { Badge, Button, CardSection } from '@/components/ui'
import { TopBar, ActionBar } from '@/components/layout'
import { ErrorState, LoadingScreen, useToast } from '@/components/feedback'
import { PlaceDetailSheet } from '@/features/places'
import { PlanScopeSheet } from '@/features/itinerary'
import {
  ExtractedPlaceRow,
  SnsSourceCard,
  VerificationSummary,
  useSnsAnalysis,
} from '@/features/sns'
import { useCandidates } from '@/store'
import { ROUTES } from '@/app/routes'
import type { Place, Verification } from '@/types'

export default function ExtractResultPage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { url?: string; note?: string } }
  const toast = useToast()

  const { candidateIds, isCandidate, toggleCandidate, addCandidates } = useCandidates()

  const url = state?.url ?? ''
  const note = state?.note
  const analysis = useSnsAnalysis(url, note)
  const [detail, setDetail] = useState<Place | null>(null)
  const [scopeOpen, setScopeOpen] = useState(false)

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
  // 유튜브 영상이면 장소가 나오는 시점부터 재생하는 주소
  const mentionOf = (place: Place) => {
    const sec = content.mentionTimes?.[place.id]
    if (sec == null || content.platform !== 'youtube') return undefined
    const url = new URL(content.url)
    url.searchParams.set('t', `${sec}s`)
    return { sec, href: url.toString() }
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

      <SnsSourceCard content={content} />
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

      <div className="mx-5 mt-3 flex items-start gap-2 rounded-xl bg-ink-50 px-3 py-2.5">
        <Icon name="shield" size={15} className="mt-0.5 shrink-0 text-brand-500" />
        <p className="text-[11.5px] leading-relaxed text-ink-500">
          찾은 장소를 관광공사 공공데이터와 맞춰보고, 얼마나 확실한지 배지로 솔직하게
          보여드려요.
        </p>
      </div>

      {places.length === 0 && (
        <div className="mx-5 mt-4 rounded-2xl bg-amber-50 p-4">
          <p className="text-[13.5px] font-extrabold text-amber-700">영상에서 장소 이름을 찾지 못했어요</p>
          <p className="mt-1 text-[12px] leading-relaxed text-amber-700">
            설명글에 장소 이름이 없거나, 관광공사 카탈로그에 없는 가게일 수 있어요. 탐색에서 직접 담거나 다른
            영상으로 시도해 보세요.
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="md" onClick={() => navigate(ROUTES.explore)}>탐색에서 담기</Button>
            <Button size="md" variant="outline" onClick={() => navigate(ROUTES.home)}>다른 링크</Button>
          </div>
        </div>
      )}

      <ul className="sheet stagger mx-4 mt-4 divide-y divide-ink-100">
        {places.map((place) => (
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
        ))}
      </ul>

      <CardSection className="mx-5 mt-4" icon="search" accent="ink" title="어디서 찾았나요?">
        <div className="flex flex-wrap gap-1.5">
          {content.signals.map((signal) => (
            <Badge key={signal} className="bg-ink-50 text-ink-700">
              {signal}
            </Badge>
          ))}
        </div>
        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-500">
          영상은 받지 않아요. 자막·음성과 장면 미리보기에서 장소 이름만 글자로 뽑고, 영상·음성·사진 파일은 저장하지 않습니다.
        </p>
      </CardSection>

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
