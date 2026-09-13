import { useEffect, useState } from 'react'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge, Button, FestivalTags, Sheet } from '@/components/ui'
import { festivalStatus, formatFestivalPeriod } from '@/lib/festival'
import { FESTIVAL_SCENES } from '../constants'
import type { Festival } from '@/types'

export interface FestivalDetailSheetProps {
  festival: Festival | null
  /** 목록에서 몇 번째였는지 — 사진이 없을 때 쓰는 일러스트를 카드와 같게 맞춥니다 */
  sceneIndex?: number
  /** 일정 화면에서 열었을 때 — 여행 날짜와 겹치면 배지를 붙인다 */
  overlapsTrip?: boolean
  onClose: () => void
}

/** 축제 상세 바텀시트 */
export default function FestivalDetailSheet({ festival, sceneIndex = 0, overlapsTrip = false, onClose }: FestivalDetailSheetProps) {
  // 닫히는 동안에도 내용이 남아 있어야 시트가 자연스럽게 내려갑니다
  const [shown, setShown] = useState<Festival | null>(festival)
  useEffect(() => {
    if (festival) setShown(festival)
  }, [festival])

  if (!shown) return null

  const status = festivalStatus(shown)
  const period = formatFestivalPeriod(shown)
  const address = shown.addr || shown.place
  const hasMap = typeof shown.lat === 'number' && typeof shown.lng === 'number'

  return (
    <Sheet open={!!festival} onClose={onClose}>
      <Photo
        seed={shown.id}
        src={shown.image}
        alt={shown.title}
        kind={FESTIVAL_SCENES[sceneIndex % FESTIVAL_SCENES.length]}
        className="h-48 w-full"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-ink-900/40 text-white backdrop-blur"
          aria-label="닫기"
        >
          <Icon name="close" size={18} strokeWidth={2.2} />
        </button>
      </Photo>

      <div className="px-5 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge className="bg-ink-50 text-ink-700">{shown.city}</Badge>
          {status && <FestivalTags status={status} />}
          {overlapsTrip && <Badge className="bg-brand-50 text-brand-600">여행 기간과 겹쳐요</Badge>}
        </div>

        <h2 className="mt-2.5 text-[21px] font-extrabold tracking-tight">{shown.title}</h2>

        <dl className="mt-3 divide-y divide-ink-100 border-y border-ink-100">
          <Row icon="clock" label="기간" value={period} />
          {address && <Row icon="pin" label="장소" value={address} />}
          {shown.tel && <Row icon="phone" label="문의" value={shown.tel} href={`tel:${shown.tel.replace(/[^0-9+]/g, '')}`} />}
          {shown.homepage && <Row icon="link" label="홈페이지" value={shown.homepage} href={shown.homepage} external />}
        </dl>

        {shown.overview && (
          <div className="mt-4">
            <p className="text-[13px] font-extrabold text-ink-900">행사 소개</p>
            <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-700">
              {shown.overview}
            </p>
          </div>
        )}

        <p className="mt-4 text-[11.5px] leading-relaxed text-ink-300">
          한국관광공사 국문 관광정보 서비스(TourAPI)에서 받아온 정보예요. 일정과 장소는 주최 측 사정으로
          바뀔 수 있으니 방문 전에 한 번 더 확인해 주세요.
        </p>

        <div className="sticky bottom-0 -mx-5 mt-5 flex gap-2 border-t border-ink-100 bg-white px-5 py-3">
          {hasMap ? (
            <Button
              size="lg"
              full
              onClick={() =>
                window.open(
                  `https://map.kakao.com/link/map/${encodeURIComponent(shown.title)},${shown.lat},${shown.lng}`,
                  '_blank',
                  'noopener',
                )
              }
            >
              <Icon name="pin" size={18} strokeWidth={2.3} />
              지도에서 보기
            </Button>
          ) : (
            <Button variant="outline" size="lg" full onClick={onClose}>
              닫기
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  )
}

/** 기간·장소·문의처럼 '이름 : 값' 한 줄 */
function Row({
  icon,
  label,
  value,
  href,
  external,
}: {
  icon: 'clock' | 'pin' | 'phone' | 'link'
  label: string
  value: string
  href?: string
  external?: boolean
}) {
  const body = (
    <>
      <span className="flex shrink-0 items-center gap-1.5 text-[12.5px] text-ink-500">
        <Icon name={icon} size={13} strokeWidth={2.1} className="text-ink-300" />
        {label}
      </span>
      <span
        className={
          href
            ? 'min-w-0 flex-1 break-all text-right text-[13px] font-bold text-brand-600'
            : 'min-w-0 flex-1 break-keep text-right text-[13px] font-semibold text-ink-900'
        }
      >
        {value}
      </span>
    </>
  )
  return (
    <div className="flex items-start gap-3 py-2.5">
      {href ? (
        <a
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer noopener' : undefined}
          className="flex w-full items-start gap-3"
        >
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  )
}
