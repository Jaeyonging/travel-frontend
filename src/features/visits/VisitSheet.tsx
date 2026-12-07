import { useEffect, useState } from 'react'
import Icon from '@/components/icon'
import { Button, Sheet } from '@/components/ui'
import { placeTitle } from '@/lib/placeName'
import type { PlaceVisit } from '@/types'

/** 오늘 날짜 (YYYY-MM-DD, 기기 시간대) */
export function todayYmd() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface VisitFormProps {
  /** 이미 남긴 기록 (있으면 고치기) */
  current?: PlaceVisit
  /** 새 기록의 처음 날짜 (일정에서 남길 땐 그날). 없으면 오늘 */
  defaultDate?: string
  busy?: boolean
  onSave: (rating: number | null, note: string, visitedOn: string) => void
  onRemove: () => void
}

/** 다녀온 날짜·별점·한 줄 메모 입력 (시트 안에 넣어 쓴다) */
export function VisitForm({ current, defaultDate, busy, onSave, onRemove }: VisitFormProps) {
  const today = todayYmd()
  const [rating, setRating] = useState<number | null>(current?.rating ?? null)
  const [note, setNote] = useState(current?.note ?? '')
  const [date, setDate] = useState(current?.visitedOn ?? defaultDate ?? today)

  return (
    <div className="px-5 pb-6">
      <div className="flex justify-center gap-1.5 py-2" role="radiogroup" aria-label="별점">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n}점`}
            onClick={() => setRating(rating === n ? null : n)}
            className="pressable-sm p-1"
          >
            <Icon name="star" size={32} filled={rating !== null && n <= rating} className={rating !== null && n <= rating ? 'text-amber-500' : 'text-ink-200'} />
          </button>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 ring-1 ring-inset ring-ink-200 focus-within:ring-brand-500">
        <span className="shrink-0 text-[13px] font-bold text-ink-500">다녀온 날</span>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-right text-[14px] font-bold tabular-nums text-ink-900 outline-none"
        />
      </label>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 200))}
        placeholder="한 줄 메모 (나만 봐요)"
        className="mt-2.5 w-full rounded-2xl bg-paper px-4 py-3.5 text-[14px] text-ink-900 outline-none ring-1 ring-inset ring-ink-200 placeholder:text-ink-300 focus:ring-brand-500"
      />
      <Button size="lg" full className="mt-4" disabled={busy || !date} onClick={() => onSave(rating, note, date)}>
        {current ? '고치기' : '다녀왔어요'}
      </Button>
      {current && (
        <button type="button" disabled={busy} onClick={onRemove} className="pressable mt-3 w-full py-2 text-[13px] font-bold text-coral-600">
          기록 지우기
        </button>
      )}
    </div>
  )
}

export interface VisitSheetProps extends VisitFormProps {
  /** 기록할 장소 (null 이면 닫힘) */
  place: { id: string; name: string } | null
  onClose: () => void
}

/** 다녀온 곳 기록 — 날짜·별점·한 줄 메모 (나만 본다) */
export default function VisitSheet({ place, onClose, ...form }: VisitSheetProps) {
  // 닫히는 동안에도 내용이 남아 있도록 마지막 장소를 붙잡아 둔다
  const [shown, setShown] = useState(place)
  useEffect(() => {
    if (place) setShown(place)
  }, [place])
  const target = place ?? shown

  return (
    <Sheet open={Boolean(place)} onClose={onClose} title={target ? placeTitle(target.name) : ''}>
      {target && <VisitForm key={target.id} {...form} />}
    </Sheet>
  )
}
