import { VERIFICATION_META, VERIFICATION_ORDER } from '@/lib/constants'
import type { Place, Verification } from '@/types'

/** 분석 결과 상단의 검증 단계 요약 배너 */
export default function VerificationSummary({
  places,
  levelOf = (p) => p.verification,
}: {
  places: Place[]
  /** 이 분석에서의 확실도 — 없으면 장소 자체의 검증 상태 */
  levelOf?: (place: Place) => Verification
}) {
  return (
    <div className="surface mx-5 p-4">
      <p className="flex items-baseline gap-1.5">
        <span className="text-[32px] font-extrabold leading-none tracking-[-0.03em] text-brand-600">{places.length}</span>
        <span className="text-[15px] font-extrabold text-ink-900">곳의 강원도 여행지를 찾았어요</span>
      </p>
      <div className="mt-3 flex gap-1.5">
        {VERIFICATION_ORDER.map((level) => {
          const count = places.filter((p) => levelOf(p) === level).length
          if (!count) return null
          return (
            <span
              key={level}
              className="rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-bold text-ink-700"
            >
              {VERIFICATION_META[level].label} {count}
            </span>
          )
        })}
      </div>
      {places.some((p) => levelOf(p) !== 'confirmed') && (
        <p className="mt-2 text-[11.5px] text-ink-500">확인됨이 아닌 곳은 주소가 맞는지 봐 주세요</p>
      )}
    </div>
  )
}
