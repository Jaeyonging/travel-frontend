import { useEffect, useState } from 'react'
import Icon from '@/components/icon'
import { Sheet } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { api, toApiError } from '@/lib/api'
import { CATEGORY_META } from '@/lib/constants'
import { useCandidates, useCatalog } from '@/store'
import type { KakaoPlaceHit } from '@/types'

export interface AddPlaceSheetProps {
  open: boolean
  onClose: () => void
  /** 탐색 검색창에 적어 둔 말로 바로 찾기 시작 */
  initialQuery?: string
}

type Status = 'idle' | 'loading' | 'done' | 'error'

/**
 * 목록에 없는 곳을 카카오맵에서 찾아 담기.
 * 탐색 목록은 관광공사 등록 장소만이라, 새로 생긴 가게나 작은 숙소는 링크 분석 말고는 담을 길이 없었다.
 */
export default function AddPlaceSheet({ open, onClose, initialQuery = '' }: AddPlaceSheetProps) {
  const [query, setQuery] = useState(initialQuery)
  const [hits, setHits] = useState<KakaoPlaceHit[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const { isCandidate, addCandidates } = useCandidates()
  const { addPlaces } = useCatalog()
  const toast = useToast()

  useEffect(() => {
    if (open) setQuery(initialQuery)
  }, [open, initialQuery])

  // 입력을 멈추고 0.35초 뒤에 찾는다
  useEffect(() => {
    if (!open) return
    const q = query.trim()
    if (q.length < 2) {
      setHits([])
      setStatus('idle')
      return
    }
    let alive = true
    setStatus('loading')
    const timer = window.setTimeout(() => {
      api
        .searchKakaoPlaces(q)
        .then((r) => {
          if (!alive) return
          setHits(r.places)
          setStatus('done')
        })
        .catch((e) => {
          if (!alive) return
          setError(toApiError(e).serverMessage ?? '검색하지 못했어요. 잠시 후 다시 시도해 주세요.')
          setStatus('error')
        })
    }, 350)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [query, open])

  const idOf = (hit: KakaoPlaceHit) => hit.existingId ?? `p-k${hit.kakaoId}`

  const add = async (hit: KakaoPlaceHit) => {
    if (hit.existingId) {
      addCandidates([hit.existingId])
      toast(`'${hit.name}' 담았어요`, 'success')
      return
    }
    setBusyId(hit.kakaoId)
    try {
      const { place } = await api.addManualPlace(query.trim(), hit.kakaoId)
      addPlaces([place])
      addCandidates([place.id])
      toast(`'${place.name}' 담았어요`, 'success')
    } catch (e) {
      toast(toApiError(e).serverMessage ?? '담지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="직접 찾아 담기">
      <div className="px-5">
        <p className="text-[12.5px] leading-relaxed text-ink-500">
          목록에 없는 가게나 숙소를 카카오맵에서 찾아요. 강원도 안의 장소만 나와요.
        </p>

        <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-white px-3.5 ring-1 ring-inset ring-ink-200 transition focus-within:ring-[1.5px] focus-within:ring-brand-400">
          <Icon name="search" size={17} className="shrink-0 text-ink-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="장소 이름 (예: 강릉 테라로사)"
            aria-label="찾을 장소 이름"
            className="h-11 w-full bg-transparent text-[16px] outline-none placeholder:text-[14px] placeholder:text-ink-300"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="지우기"
              className="pressable-sm shrink-0 rounded-full bg-ink-50 p-1 text-ink-500"
            >
              <Icon name="close" size={13} strokeWidth={2.6} />
            </button>
          )}
        </div>

        <div className="mt-2 min-h-[180px]">
          {status === 'idle' && (
            <p className="py-6 text-center text-[12.5px] text-ink-300">두 글자 이상 입력하면 찾아드려요</p>
          )}
          {status === 'loading' && (
            <div className="space-y-2 pt-2" aria-label="찾는 중">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[58px] animate-pulse rounded-xl bg-ink-50" />
              ))}
            </div>
          )}
          {status === 'error' && <p className="py-6 text-center text-[12.5px] font-semibold text-coral-600">{error}</p>}
          {status === 'done' && hits.length === 0 && (
            <p className="py-6 text-center text-[12.5px] leading-relaxed text-ink-500">
              강원도 안에서 찾지 못했어요.
              <br />
              시군 이름을 붙여 보세요 (예: 속초 ○○)
            </p>
          )}
          {status === 'done' && hits.length > 0 && (
            <ul className="divide-y divide-ink-100">
              {hits.map((hit) => {
                const saved = isCandidate(idOf(hit))
                const busy = busyId === hit.kakaoId
                return (
                  <li key={hit.kakaoId} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold">{hit.name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-500">
                        <span aria-hidden className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: CATEGORY_META[hit.category].dot }} />
                        {CATEGORY_META[hit.category].label} · {hit.city}
                        {hit.existingId && <span className="font-semibold text-brand-600">· 목록에 있어요</span>}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-ink-300">{hit.address}</p>
                    </div>
                    <button
                      type="button"
                      disabled={saved || Boolean(busyId)}
                      onClick={() => add(hit)}
                      className={
                        saved
                          ? 'h-8 shrink-0 rounded-full bg-ink-50 px-3.5 text-[12.5px] font-bold text-ink-500 ring-1 ring-inset ring-ink-200'
                          : 'pressable h-8 shrink-0 rounded-full bg-brand-500 px-3.5 text-[12.5px] font-bold text-white disabled:opacity-60'
                      }
                    >
                      {saved ? '담김' : busy ? '담는 중…' : '담기'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-300">
          직접 추가한 곳은 공공데이터 확인 전이라 '확인필요'로 표시돼요. 일정과 길찾기에는 그대로 쓸 수 있어요.
        </p>
      </div>
    </Sheet>
  )
}
