import { useState } from 'react'
import Icon from '@/components/icon'
import { formatMinutes } from '@/lib/format'
import { openKakaoRoute } from '@/lib/kakaoLinks'
import type { MoveInfo, Place, TransitLeg } from '@/types'

export interface MoveBadgeProps {
  move: MoveInfo
  /** 출발·도착 장소 — 둘 다 있으면 카카오맵 길찾기 버튼을 보여준다 */
  from?: Place
  to?: Place
  /** 출발지 이름 (뚜벅이 도착지에서 출발하는 첫 구간) — 있으면 '전날 마지막 장소' 대신 보여준다 */
  fromLabel?: string
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

/** 도시 간 대중교통 구간 한 줄 (시외버스/열차 시간표) */
function LegRow({ leg }: { leg: TransitLeg }) {
  const [open, setOpen] = useState(false)
  const label = leg.type === 'train' ? '열차' : '시외버스'
  return (
    <div className="rounded-xl bg-white px-3 py-2.5">
      <div className="flex items-start gap-2">
        <span className="mt-px shrink-0 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10.5px] font-extrabold text-white">
          {label}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold text-ink-900">
            {leg.from} → {leg.to}
            {leg.durationMin !== null && <span className="ml-1.5 font-semibold text-ink-500">약 {formatMinutes(leg.durationMin)}</span>}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-500">
            첫차 {leg.firstDep} · 막차 {leg.lastDep} · 하루 {leg.count}회
            {leg.fare ? ` · ${won(leg.fare)}~` : ''}
            {leg.grades.length > 0 ? ` · ${leg.grades.join('/')}` : ''}
          </p>
          {(leg.timetableMissing || leg.approxDate) && (
            <p className="mt-0.5 text-[10.5px] text-ink-300">
              {leg.timetableMissing ? '이 방향 시간표가 등록되지 않아 반대 방향 기준으로 보여드려요. ' : ''}
              {leg.approxDate ? '여행일 시간표는 아직 없어 현재 운행 시간표 기준이에요.' : ''}
            </p>
          )}
          {open && leg.departures.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {leg.departures.map((t) => (
                <span key={t} className="rounded-md bg-ink-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-700">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        {leg.departures.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setOpen((v) => !v)
            }}
            className="pressable shrink-0 rounded-md px-1.5 py-1 text-[11px] font-bold text-brand-600"
          >
            {open ? '접기' : '시간표'}
          </button>
        )}
      </div>
    </div>
  )
}

/** 장소 사이 이동 거리·시간 표시 (+ 카카오맵 길찾기, 대중교통 시간표) */
export default function MoveBadge({ move, from, to, fromLabel }: MoveBadgeProps) {
  const transit = move.mode === 'transit'
  const canRoute = Boolean(from && to) && move.mode !== 'walk'
  const legs = move.transit?.legs ?? []

  return (
    <div className="py-1">
      {/* 번호 원(24) + 간격(12) 만큼 비워 점선 오른쪽에 붙인다 */}
      <div className="flex items-center gap-2.5 pl-9">
        <span className="flex min-w-0 flex-wrap items-center gap-x-1 text-[11.5px] font-semibold tabular-nums text-ink-500">
          <Icon name={move.mode === 'walk' ? 'walk' : 'car'} size={12} className="shrink-0" />
          {fromLabel ? <span className="text-ink-300">{fromLabel} →</span> : move.fromPrevDay && <span className="text-ink-300">전날 마지막 장소 →</span>}
          <span className="whitespace-nowrap">
            {move.distanceKm}km · {transit ? '약 ' : ''}{formatMinutes(move.minutes)}
          </span>
          {move.transit?.taxi && <span className="whitespace-nowrap text-ink-300">· 택시 약 {won(move.transit.taxi.fare)}</span>}
        </span>
        {canRoute && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              openKakaoRoute(from!, to!, transit ? 'PUBLICTRANSIT' : 'CAR')
            }}
            className="pressable flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[11.5px] font-extrabold text-brand-600"
          >
            {transit ? '대중교통 길찾기' : '카카오내비'}
          </button>
        )}
      </div>

      {transit && legs.length > 0 && (
        <div className="relative z-[1] ml-9 mt-1.5 space-y-1.5 rounded-xl bg-ink-50 p-2">
          {legs.map((leg) => (
            <LegRow key={`${leg.type}-${leg.from}`} leg={leg} />
          ))}
          <p className="px-1 text-[10.5px] text-ink-300">
            시내 구간은 "대중교통 길찾기"에서 · 출처: 국토교통부 TAGO
          </p>
        </div>
      )}
    </div>
  )
}
