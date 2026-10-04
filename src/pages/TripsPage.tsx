import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { TopBar } from '@/components/layout'
import { EmptyState } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { TripCard } from '@/features/itinerary'
import { formatDateRange, formatKm } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { localDateString, useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'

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
          className="pressable relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl bg-brand-500 p-4 text-left"
        >
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-inset ring-white/25">
            <span aria-hidden className="absolute inset-0 animate-ripple rounded-2xl bg-white/25" />
            <Icon name="sparkle" size={21} strokeWidth={2.1} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[16px] font-extrabold text-white">새 일정 만들기</p>
            <p className="mt-0.5 text-[12.5px] text-brand-100">
              {candidates.length >= 2
                ? `담은 ${candidates.length}곳으로 시작`
                : '시군만 골라도 추천해 드려요'}
            </p>
          </div>
          <Icon name="chevron-right" size={18} className="text-white/70" />
        </button>
      </div>

      {savedTrips.length === 0 && <EmptyState compact icon="route" title="아직 만든 일정이 없어요" />}

      {past.length > 0 && (
      <section className="mt-8 px-5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[19px] font-extrabold tracking-tight">지난 여행</h2>
          {past.length > 0 && (
            <span className="text-[12.5px] font-bold text-ink-300">{past.length}개</span>
          )}
        </div>
        {past.length > 0 && (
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
      )}

    </div>
  )
}
