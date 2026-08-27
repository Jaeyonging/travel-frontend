import Icon from '@/components/icon'
import { VERIFICATION_META } from '@/lib/constants'
import type { Place } from '@/types'

/** 장소 상세의 출처·검증 정보 블록 — 공공데이터 장소와 카카오맵에서 찾은 장소를 구분해 설명 */
export default function PlaceVerificationCard({ place }: { place: Place }) {
  const fromKakao = place.id.startsWith('p-k') || place.contentTypeName === '카카오 장소'
  const rows: [string, string][] = fromKakao
    ? [['출처', '카카오맵 장소 검색'], ...(place.openHours ? ([['운영시간', place.openHours]] as [string, string][]) : [])]
    : [
        ['관광 유형', place.contentTypeName ?? '매칭 없음'],
        ...(place.contentId ? ([['관광공사 ID', place.contentId]] as [string, string][]) : []),
        ...(place.openHours ? ([['운영시간', place.openHours]] as [string, string][]) : []),
      ]

  return (
    <div className="rounded-2xl bg-paper p-4 ring-1 ring-inset ring-ink-100">
      <p className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-ink-900">
        <Icon name={fromKakao ? 'pin' : 'shield'} size={15} className="text-brand-500" />
        {fromKakao ? '카카오맵에서 찾은 장소' : '공공데이터 검증'}
      </p>
      <p className="mt-1.5 text-[12px] leading-relaxed text-ink-500">
        {fromKakao
          ? '관광공사 목록에는 없지만 카카오맵에 등록된 실제 장소예요. 주소와 위치는 카카오맵 기준이고, 일정과 길찾기에 그대로 쓸 수 있어요.'
          : VERIFICATION_META[place.verification].help}
      </p>
      {rows.length > 0 && (
        <dl className="mt-3 space-y-1.5 text-[12px]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-3">
              <dt className="w-16 shrink-0 text-ink-300">{label}</dt>
              <dd className="flex-1 text-ink-700">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {fromKakao && (
        <a
          href={`https://place.map.kakao.com/${place.id.slice(3)}`}
          target="_blank"
          rel="noreferrer"
          className="pressable mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink-700 ring-1 ring-inset ring-ink-200"
        >
          카카오맵에서 보기 <Icon name="chevron-right" size={13} strokeWidth={2.2} />
        </a>
      )}
    </div>
  )
}
