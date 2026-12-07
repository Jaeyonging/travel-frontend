import { useEffect, useState } from 'react'
import Icon from '@/components/icon'
import { Button, Sheet } from '@/components/ui'
import { placeTitle } from '@/lib/placeName'
import type { Place, PlaceVisit } from '@/types'

export interface VisitSheetProps {
  /** 기록할 장소 (null 이면 닫힘) */
  place: Place | null
  /** 이미 남긴 기록 (있으면 고치기) */
  current?: PlaceVisit
  busy?: boolean
  onSave: (rating: number | null, note: string) => void
  onRemove: () => void
  onClose: () => void
}

/** 다녀온 곳 기록 — 별점과 한 줄 메모 (나만 본다) */
export default function VisitSheet({ place, current, busy, onSave, onRemove, onClose }: VisitSheetProps) {
  const [rating, setRating] = useState<number | null>(null)
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!place) return
    setRating(current?.rating ?? null)
    setNote(current?.note ?? '')
  }, [place, current])

  return (
    <Sheet open={Boolean(place)} onClose={onClose} title={place ? placeTitle(place.name) : ''}>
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
        <input
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          placeholder="한 줄 메모 (나만 봐요)"
          className="mt-3 w-full rounded-2xl bg-paper px-4 py-3.5 text-[14px] text-ink-900 outline-none ring-1 ring-inset ring-ink-200 placeholder:text-ink-300 focus:ring-brand-500"
        />
        <Button size="lg" full className="mt-4" disabled={busy} onClick={() => onSave(rating, note)}>
          {current ? '고치기' : '다녀왔어요'}
        </Button>
        {current && (
          <button type="button" disabled={busy} onClick={onRemove} className="pressable mt-3 w-full py-2 text-[13px] font-bold text-coral-600">
            기록 지우기
          </button>
        )}
      </div>
    </Sheet>
  )
}
