import { useEffect, useRef, useState, type ReactNode } from 'react'
import Photo from '@/components/photo'
import Icon, { type IconName } from '@/components/icon'
import { Badge, Button, Sheet } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { api } from '@/lib/api'
import { CATEGORY_META } from '@/lib/constants'
import { formatCount, formatMinutes } from '@/lib/format'
import { approximateDistanceKm } from '@/lib/geo'
import { sceneOfPlace } from '@/lib/scene'
import { placeTitle, splitPlaceName } from '@/lib/placeName'
import { useCandidates, useCatalog } from '@/store'
import type { CrowdDay, CrowdLevel, Place, PlaceDetail, PlaceForecast, WeatherKind } from '@/types'
import PlaceVerificationCard from './PlaceVerificationCard'

export interface PlaceDetailSheetProps {
  place: Place | null
  onClose: () => void
}

// 한 번 받은 상세·근처 장소는 앱이 켜져 있는 동안 다시 부르지 않는다 (시트를 여닫을 때마다 기다리지 않게)
const detailCache = new Map<string, PlaceDetail | null>()
const nearbyCache = new Map<string, Place[]>()
// 날씨는 30분만 기억한다
const weatherCache = new Map<string, { at: number; value: PlaceForecast }>()
const WEATHER_ICON: Record<WeatherKind, IconName> = { sun: 'sun', partly: 'cloud-sun', cloud: 'cloud', fog: 'fog', rain: 'rain', snow: 'snow', storm: 'storm' }
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토']
const crowdCache = new Map<string, { at: number; value: CrowdDay[] }>()
const CROWD_TONE: Record<CrowdLevel, string> = { busy: 'text-amber-700', normal: 'text-ink-500', calm: 'text-brand-600' }

/** 장소 상세 바텀시트 */
export default function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  const { isCandidate, toggleCandidate } = useCandidates()
  const { snsContents, addPlaces } = useCatalog()
  const toast = useToast()
  const topRef = useRef<HTMLDivElement>(null)

  // 닫히는 동안에도 내용이 남아 있어야 시트가 자연스럽게 내려갑니다.
  // '근처 가볼 만한 곳'을 누르면 시트를 닫지 않고 이 값만 바꿔 그 장소를 보여줍니다.
  const [shown, setShown] = useState<Place | null>(place)
  useEffect(() => {
    if (place) setShown(place)
  }, [place])

  // undefined = 불러오는 중, null = 상세 없음(카카오 장소·조회 실패)
  const [detail, setDetail] = useState<PlaceDetail | null | undefined>(undefined)
  const [nearby, setNearby] = useState<Place[]>([])
  const [forecast, setForecast] = useState<PlaceForecast | null>(null)
  const [crowd, setCrowd] = useState<CrowdDay[]>([])
  const [expanded, setExpanded] = useState(false)

  const open = Boolean(place)
  const shownId = shown?.id
  useEffect(() => {
    if (!open || !shownId) return
    let alive = true
    setExpanded(false)

    if (detailCache.has(shownId)) setDetail(detailCache.get(shownId))
    else {
      setDetail(undefined)
      api
        .getPlaceDetail(shownId)
        .then((r) => {
          detailCache.set(shownId, r.detail)
          if (alive) setDetail(r.detail)
        })
        .catch(() => alive && setDetail(null))
    }

    const cachedWeather = weatherCache.get(shownId)
    if (cachedWeather && Date.now() - cachedWeather.at < 30 * 60000) setForecast(cachedWeather.value)
    else {
      setForecast(null)
      api
        .getPlaceWeather(shownId)
        .then((r) => {
          weatherCache.set(shownId, { at: Date.now(), value: r })
          if (alive) setForecast(r)
        })
        .catch(() => {})
    }

    const cachedCrowd = crowdCache.get(shownId)
    if (cachedCrowd && Date.now() - cachedCrowd.at < 30 * 60000) setCrowd(cachedCrowd.value)
    else {
      setCrowd([])
      api
        .getPlaceCrowd(shownId)
        .then((r) => {
          crowdCache.set(shownId, { at: Date.now(), value: r.days })
          if (alive) setCrowd(r.days)
        })
        .catch(() => {})
    }

    if (nearbyCache.has(shownId)) setNearby(nearbyCache.get(shownId)!)
    else {
      setNearby([])
      api
        .getNearbyPlaces(shownId, [], )
        .then((r) => {
          nearbyCache.set(shownId, r.places)
          addPlaces(r.places)
          if (alive) setNearby(r.places)
        })
        .catch(() => {})
    }
    return () => {
      alive = false
    }
    // addPlaces는 매 렌더 같은 함수라 빼 둔다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shownId])

  if (!shown) return null

  const from = snsContents.find((c) => c.id === shown.sourceContentId)
  const saved = isCandidate(shown.id)
  const title = splitPlaceName(shown.name)
  const loading = detail === undefined && Boolean(shown.contentId)

  const stats: [string, string][] = [
    ...(shown.rating > 0
      ? ([
          ['평점', shown.rating.toFixed(1)],
          ['리뷰', formatCount(shown.reviewCount)],
        ] as [string, string][])
      : []),
    ['권장 체류', formatMinutes(shown.stayMinutes)],
  ]

  const overview = detail?.overview || shown.summary
  const images = (detail?.images ?? []).filter((src) => src !== shown.image)
  const infoRows: { icon: IconName; label: string; value: string; href?: string; external?: boolean }[] = [
    { icon: 'clock' as IconName, label: shown.category === 'stay' ? '입실·퇴실' : '운영시간', value: detail?.openHours || shown.openHours },
    { icon: 'alert' as IconName, label: '쉬는 날', value: detail?.restDate ?? '' },
    { icon: 'car' as IconName, label: '주차', value: detail?.parking ?? '' },
    { icon: 'phone' as IconName, label: '문의', value: detail?.tel ?? '', href: detail?.tel ? `tel:${detail.tel.replace(/[^0-9+]/g, '')}` : undefined },
    { icon: 'link' as IconName, label: '홈페이지', value: detail?.homepage ?? '', href: detail?.homepage || undefined, external: true },
  ].filter((row) => row.value)

  const handleToggle = () => {
    toggleCandidate(shown.id)
    toast(saved ? '담은 곳에서 뺐어요' : '담은 곳에 추가했어요', saved ? 'remove' : 'success')
  }

  const openOther = (next: Place) => {
    setShown(next)
    topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <div ref={topRef} />
      <Photo seed={shown.id} src={shown.image} alt={shown.name} kind={sceneOfPlace(shown)} className="h-48 w-full">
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
          <Badge className={CATEGORY_META[shown.category].className}>
            {CATEGORY_META[shown.category].label}
          </Badge>
          <Badge className="bg-ink-50 text-ink-700">{shown.city}</Badge>
          {title.label && <Badge className="bg-brand-50 text-brand-500">{title.label}</Badge>}
        </div>

        <h2 className="mt-2.5 text-[21px] font-extrabold tracking-tight">{title.name}</h2>
        {shown.address && (
          <p className="mt-1.5 flex items-start gap-1 text-[12.5px] leading-relaxed text-ink-500">
            <Icon name="pin" size={13} className="mt-0.5 shrink-0 text-ink-300" />
            {shown.address}
          </p>
        )}

        {/* 소개 — 길면 네 줄까지만 보이고 '더보기' */}
        {loading ? (
          <div className="mt-3 space-y-2" aria-label="상세 정보 불러오는 중">
            {[100, 92, 70].map((w) => (
              <div key={w} className="h-3.5 animate-pulse rounded bg-ink-100" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : (
          overview && (
            <div className="mt-3">
              <p className={`whitespace-pre-line text-[13.5px] leading-relaxed text-ink-700 ${expanded ? '' : 'line-clamp-4'}`}>
                {overview}
              </p>
              {overview.length > 120 && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="pressable mt-1 text-[12.5px] font-bold text-brand-600"
                >
                  {expanded ? '접기' : '더보기'}
                </button>
              )}
            </div>
          )
        )}

        {images.length > 0 && (
          <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
            {images.map((src, i) => (
              <Photo
                key={src}
                seed={`${shown.id}-${i}`}
                src={src}
                alt={`${shown.name} 사진 ${i + 2}`}
                width={320}
                kind={sceneOfPlace(shown)}
                className="h-24 w-32 shrink-0 rounded-xl ring-1 ring-inset ring-ink-900/5"
              />
            ))}
          </div>
        )}

        {forecast?.available && (
          <section className="mt-4">
            <p className="flex items-baseline justify-between text-[13px] font-extrabold text-ink-900">
              {crowd.length > 0 ? '날씨 · 붐비는 정도' : '날씨'}
              <span className="text-[11px] font-medium text-ink-300">{forecast.source}</span>
            </p>
            <div className="mt-2 grid grid-cols-5 rounded-2xl py-3 ring-1 ring-inset ring-ink-100">
              {forecast.days.map((d, i) => (
                <div key={d.date} className="flex flex-col items-center gap-1 text-center">
                  <span className="text-[11.5px] font-bold text-ink-500">
                    {i === 0 ? '오늘' : DAY_NAMES[new Date(`${d.date}T00:00:00`).getDay()]}
                  </span>
                  <Icon name={WEATHER_ICON[d.kind]} size={20} strokeWidth={1.9} className="text-brand-600" />
                  <span className="text-[12.5px] font-extrabold tabular-nums text-ink-900">
                    {Math.round(d.tmin)}° / {Math.round(d.tmax)}°
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums text-ink-500">{d.pop !== null ? `${d.pop}%` : ''}</span>
                  {(() => {
                    const c = crowd.find((x) => x.date === d.date)
                    return c ? <span className={`text-[11.5px] font-extrabold ${CROWD_TONE[c.level]}`}>{c.label}</span> : null
                  })()}
                </div>
              ))}
            </div>
            {crowd.length > 0 && <p className="mt-1.5 text-right text-[10.5px] text-ink-300">붐비는 정도 출처: ⓒ한국관광공사</p>}
            {forecast.alerts.length > 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-extrabold text-coral-600">
                <Icon name="alert" size={14} strokeWidth={2.2} className="shrink-0" />
                {forecast.alerts.join(' · ')}
              </p>
            )}
          </section>
        )}

        {infoRows.length > 0 && (
          <dl className="mt-4 divide-y divide-ink-100 border-y border-ink-100">
            {infoRows.map((row) => (
              <InfoRow key={row.label} {...row} />
            ))}
          </dl>
        )}

        {shown.pet && (
          <div className="mt-4 rounded-xl bg-forest-50 p-4">
            <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-forest-600">
              <Icon name="paw" size={15} strokeWidth={2.2} />
              반려동물과 함께 갈 수 있어요
            </p>
            {detail?.pet ? (
              <>
                <dl className="mt-2 space-y-1.5 text-[12.5px]">
                  {([
                    ['동반 구역', detail.pet.type],
                    ['가능한 동물', detail.pet.animals],
                    ['준비할 것', detail.pet.need],
                    ['구비 시설', detail.pet.facility],
                    ['대여 용품', detail.pet.rental],
                  ] as [string, string][])
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label} className="flex gap-3">
                        <dt className="w-[70px] shrink-0 text-ink-500">{label}</dt>
                        <dd className="min-w-0 flex-1 font-semibold text-ink-900">{value}</dd>
                      </div>
                    ))}
                </dl>
                {detail.pet.etc && (
                  <p className="mt-2 whitespace-pre-line text-[12px] leading-relaxed text-ink-700">{detail.pet.etc}</p>
                )}
              </>
            ) : (
              <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
                한국관광공사 반려동물 동반여행 정보에 등록된 곳이에요.
              </p>
            )}
            <p className="mt-2 text-[11px] text-ink-500">방문 전에 한 번 더 확인해 주세요</p>
          </div>
        )}

        <div className={`mt-4 grid divide-x divide-ink-200 border-y border-ink-200 ${stats.length === 1 ? 'grid-cols-1' : 'grid-cols-3'}`}>
          {stats.map(([label, value]) => (
            <div key={label} className="py-3 text-center">
              <p className="text-[11px] text-ink-300">{label}</p>
              <p className="mt-0.5 text-[14px] font-extrabold">{value}</p>
            </div>
          ))}
        </div>

        {from && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-ink-50 p-3 text-ink-900">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand-600">
              <Icon name={from.platform === 'youtube' ? 'play' : from.platform === 'web' ? 'link' : 'instagram'} size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-ink-500">이 콘텐츠에서 발견했어요</p>
              <p className="line-clamp-1 text-[13px] font-bold">{from.title}</p>
            </div>
          </div>
        )}

        {nearby.length > 0 && (
          <section className="mt-5">
            <p className="text-[13px] font-extrabold text-ink-900">근처 가볼 만한 곳</p>
            <ul className="mt-2 divide-y divide-ink-100 rounded-2xl ring-1 ring-inset ring-ink-100">
              {nearby.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => openOther(p)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-ink-50"
                  >
                    <Photo seed={p.id} src={p.image} width={160} kind={sceneOfPlace(p)} className="h-11 w-11 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold">{placeTitle(p.name)}</span>
                      <span className="block text-[11.5px] text-ink-500">
                        {CATEGORY_META[p.category].label} · {approximateDistanceKm(shown, p).toFixed(1)}km
                        {isCandidate(p.id) && ' · 담은 곳'}
                      </span>
                    </span>
                    <Icon name="chevron-right" size={16} className="shrink-0 text-ink-300" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-4">
          <PlaceVerificationCard place={shown} />
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {shown.tags.map((tag) => (
            <span key={tag} className="rounded-lg bg-ink-50 px-2 py-1 text-[11.5px] text-ink-500">
              #{tag}
            </span>
          ))}
        </div>

        <div className="sticky bottom-0 -mx-5 mt-5 flex gap-2 border-t border-ink-100 bg-white px-5 py-3">
          <Button
            variant="outline"
            size="lg"
            className="shrink-0 px-4"
            onClick={() =>
              window.open(
                `https://map.kakao.com/link/map/${encodeURIComponent(placeTitle(shown.name))},${shown.lat},${shown.lng}`,
                '_blank',
                'noopener',
              )
            }
          >
            <Icon name="pin" size={17} strokeWidth={2.2} />
            지도
          </Button>
          <Button variant={saved ? 'outline' : 'primary'} size="lg" full onClick={handleToggle}>
            <Icon name={saved ? 'check' : 'plus'} size={18} strokeWidth={2.3} />
            {saved ? '담은 곳에 있어요' : '담기'}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}

/** '이름 : 값' 한 줄 — 전화·홈페이지는 눌러서 바로 연결 */
function InfoRow({
  icon,
  label,
  value,
  href,
  external,
}: {
  icon: IconName
  label: string
  value: string
  href?: string
  external?: boolean
}) {
  const body: ReactNode = (
    <>
      <span className="flex w-[74px] shrink-0 items-center gap-1.5 text-[12.5px] text-ink-500">
        <Icon name={icon} size={13} strokeWidth={2.1} className="text-ink-300" />
        {label}
      </span>
      <span
        className={
          href
            ? 'min-w-0 flex-1 break-all text-[13px] font-bold text-brand-600'
            : 'min-w-0 flex-1 break-keep text-[13px] font-semibold text-ink-900'
        }
      >
        {value}
      </span>
    </>
  )
  return (
    <div className="py-2.5">
      {href ? (
        <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer noopener' : undefined} className="flex items-start gap-3">
          {body}
        </a>
      ) : (
        <div className="flex items-start gap-3">{body}</div>
      )}
    </div>
  )
}
