import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { TopBar } from '@/components/layout'
import { Ridge } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { TripCard } from '@/features/itinerary'
import { formatDateRange, formatKm, formatPercent } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { localDateString, useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'

const TIPS = [
  '같은 권역(동해안권 등) 안에서 장소를 고르면 이동 시간이 확 줄어요.',
  '숙소를 하나 담아두면 1일차 마지막·2일차 시작이 자연스러워져요.',
  '확인필요로 표시된 장소는 담기 전에 한 번 확인해 주세요.',
]

export default function TripsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { getItinerary, savedTripIds, removeSavedTrip } = useTrip()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const { getPlace } = useCatalog()
  const { candidates } = useCandidates()

  const savedTrips = savedTripIds
    .map((id) => getItinerary(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
  // 종료일이 오늘보다 이전이면 지난 여행 (기기 날짜 기준)
  const today = localDateString(new Date())
  const upcoming = savedTrips.filter((t) => (t.endDate || t.startDate) >= today)
  const past = savedTrips
    .filter((t) => (t.endDate || t.startDate) < today)
    .sort((a, b) => (b.endDate || b.startDate).localeCompare(a.endDate || a.startDate))

  return (
    <div className="pb-8">
      <TopBar title="내 일정" />

      <div className="space-y-3 px-5 pt-4">
        {upcoming.map((trip) => (
          <div key={trip.id} className="surface overflow-hidden">
            <TripCard itinerary={trip} onOpen={() => navigate(ROUTES.plan(trip.id))} />
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold text-ink-700">
                  {formatDateRange(trip.startDate, trip.endDate)}
                </p>
                {confirmId === trip.id ? (
                  <span className="flex items-center gap-1.5 text-[12px]">
                    <span className="text-ink-500">삭제할까요?</span>
                    <button
                      type="button"
                      onClick={() => {
                        removeSavedTrip(trip.id)
                        setConfirmId(null)
                        toast('일정을 삭제했어요', 'remove')
                      }}
                      className="pressable rounded-md bg-coral-500 px-2 py-1 font-bold text-white"
                    >
                      삭제
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="pressable rounded-md border border-ink-200 px-2 py-1 font-bold text-ink-700"
                    >
                      취소
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(trip.id)}
                    aria-label="일정 삭제"
                    className="pressable rounded-md p-1 text-ink-300 active:text-coral-500"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-500">
                <span>장소 {trip.summary.totalPlaces}곳</span>
                <span>이동 {formatKm(trip.summary.totalDistanceKm)}</span>
                <span>SNS 반영 {formatPercent(trip.summary.snsPlaceRatio)}</span>
              </div>
              <div className="mt-3 flex -space-x-2">
                {trip.days
                  .flatMap((day) => day.items)
                  .slice(0, 7)
                  .map((item) => getPlace(item.placeId))
                  .map(
                    (place) =>
                      place && (
                        <Photo
                          key={place.id}
                          seed={place.id}
                          src={place.image} width={160}
                          kind={sceneOfPlace(place)}
                          className="h-8 w-8 rounded-full ring-2 ring-white"
                        />
                      ),
                  )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 pt-4">
        <button
          type="button"
          onClick={() => navigate(ROUTES.planNew)}
          className="pressable topo-light relative flex w-full items-center gap-3.5 overflow-hidden rounded-[20px] bg-brand-500 p-4 text-left shadow-glow"
        >
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-inset ring-white/25">
            <span aria-hidden className="absolute inset-0 animate-ripple rounded-2xl bg-white/25" />
            <Icon name="sparkle" size={21} strokeWidth={2.1} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[16px] font-extrabold text-white">새 일정 만들기</p>
            <p className="mt-0.5 text-[12.5px] text-brand-100">
              담아둔 {candidates.length}곳으로 바로 시작할 수 있어요
            </p>
          </div>
          <Icon name="chevron-right" size={18} className="text-white/70" />
        </button>
      </div>

      <section className="mt-8 px-5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[19px] font-extrabold tracking-tight">지난 여행</h2>
          {past.length > 0 && (
            <span className="text-[12.5px] font-bold text-ink-300">{past.length}개</span>
          )}
        </div>
        {past.length === 0 ? (
          <div className="surface topo-soft mt-3 flex items-center gap-3.5 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink-50 text-ink-300">
              <Icon name="route" size={20} strokeWidth={1.9} />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-ink-700">아직 지난 여행이 없어요</p>
              <p className="mt-0.5 text-[12px] text-ink-500">여행이 끝나면 다녀온 일정이 여기에 모여요</p>
            </div>
          </div>
        ) : (
          <ul className="surface mt-3 divide-y divide-ink-100 px-4">
            {past.map((trip) => {
              const places = trip.days.flatMap((d) => d.items).map((i) => getPlace(i.placeId)).filter(Boolean)
              return (
                <li key={trip.id} className="flex items-center gap-3 py-3">
                  <button type="button" onClick={() => navigate(ROUTES.plan(trip.id))} className="pressable flex min-w-0 flex-1 items-center gap-3 text-left">
                    <div className="flex shrink-0 -space-x-2">
                      {places.slice(0, 3).map(
                        (place) =>
                          place && (
                            <Photo key={place.id} seed={place.id} src={place.image} width={160} kind={sceneOfPlace(place)} className="h-9 w-9 rounded-full ring-2 ring-paper" />
                          ),
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold">{trip.title}</p>
                      <p className="mt-0.5 text-[12px] text-ink-500">
                        {formatDateRange(trip.startDate, trip.endDate)} · {trip.summary.totalPlaces}곳 · 다녀옴
                      </p>
                    </div>
                  </button>
                  {confirmId === trip.id ? (
                    <span className="flex shrink-0 items-center gap-1.5 text-[12px]">
                      <button
                        type="button"
                        onClick={() => {
                          removeSavedTrip(trip.id)
                          setConfirmId(null)
                          toast('일정을 삭제했어요', 'remove')
                        }}
                        className="pressable rounded-md bg-coral-500 px-2 py-1 font-bold text-white"
                      >
                        삭제
                      </button>
                      <button type="button" onClick={() => setConfirmId(null)} className="pressable rounded-md border border-ink-200 px-2 py-1 font-bold text-ink-700">
                        취소
                      </button>
                    </span>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(ROUTES.planNew, {
                            state: {
                              placeIds: trip.days.flatMap((d) => d.items.map((i) => i.placeId)),
                              condition: { transport: trip.transport, companion: trip.companion, themes: trip.themes },
                            },
                          })
                        }
                        className="pressable rounded-lg bg-brand-50 px-2 py-1.5 text-[11.5px] font-bold text-brand-600"
                      >
                        다시 가기
                      </button>
                      <button type="button" onClick={() => setConfirmId(trip.id)} aria-label="일정 삭제" className="pressable rounded-md p-1 text-ink-300 active:text-coral-500">
                        <Icon name="trash" size={16} />
                      </button>
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mt-8 px-5">
        <h2 className="text-[19px] font-extrabold tracking-tight">일정을 더 잘 만드는 법</h2>
        <div className="surface topo-soft mt-3 p-4">
          <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-700">
            {TIPS.map((tip) => (
              <li key={tip} className="flex gap-2.5">
                <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-500">
                  <Icon name="check" size={10} strokeWidth={3} />
                </span>
                {tip}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => navigate(ROUTES.home)}
            className="pressable mt-4 flex items-center gap-0.5 text-[13px] font-bold text-brand-500"
          >
            SNS 링크로 장소 더 담기 <Icon name="chevron-right" size={14} strokeWidth={2.2} />
          </button>
        </div>
      </section>

      <Ridge className="mt-10 opacity-70" />
    </div>
  )
}
