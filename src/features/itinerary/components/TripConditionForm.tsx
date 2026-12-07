import { useEffect, useState, type ReactNode } from 'react'
import Icon from '@/components/icon'
import { CardSection, Chip, DateRangeSheet, type CardAccent } from '@/components/ui'
import { cn } from '@/lib/cn'
import { COMPANION_OPTIONS, PACE_OPTIONS, THEME_OPTIONS, TRANSPORT_OPTIONS } from '@/lib/constants'
import { formatDateRangeShort, nightsBetween } from '@/lib/format'
import { api } from '@/lib/api'
import type { Hub, TripCondition } from '@/types'

export interface TripConditionFormProps {
  value: TripCondition
  onChange: (next: TripCondition) => void
  /** 이 폼 앞에 다른 단계가 있으면 그 수만큼 번호를 민다 (시군 고르기가 1번일 때 1) */
  stepOffset?: number
  /** 일정에 넣을 장소 — 대중교통일 때 가까운 역·터미널을 고르게 한다 */
  placeIds?: string[]
}

/** 일정 생성 조건 입력 폼 (한 화면에 모두 노출) */
export default function TripConditionForm({ value, onChange, stepOffset = 0, placeIds = [] }: TripConditionFormProps) {
  const [calendarOpen, setCalendarOpen] = useState(false)
  const patch = (partial: Partial<TripCondition>) => onChange({ ...value, ...partial })
  const nights = nightsBetween(value.startDate, value.endDate)

  // 뚜벅이: 고른 장소(없으면 고른 시군)에서 가까운 역·터미널
  const [hubs, setHubs] = useState<Hub[]>([])
  const hubKey = value.transport === 'transit' ? `${placeIds.join(',')}|${value.cities.join(',')}` : ''
  useEffect(() => {
    if (!hubKey) return
    let alive = true
    api
      .getHubs(placeIds, value.cities)
      .then((r) => alive && setHubs(r.hubs))
      .catch(() => alive && setHubs([]))
    return () => {
      alive = false
    }
    // hubKey 가 장소·시군 변화를 대표한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hubKey])

  const toggleTheme = (theme: string) =>
    patch({
      themes: value.themes.includes(theme)
        ? value.themes.filter((t) => t !== theme)
        : [...value.themes, theme],
    })

  return (
    <>
      <Block step={stepOffset + 1} accent="amber" title="언제 가시나요?">
        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          className="pressable flex w-full items-center gap-3 rounded-2xl border border-ink-200 px-4 py-3.5 text-left active:bg-ink-50"
        >
          <Icon name="clock" size={18} className="shrink-0 text-brand-500" />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-extrabold tracking-tight">
              {formatDateRangeShort(value.startDate, value.endDate)}
            </span>
            <span className="mt-0.5 block text-[11.5px] text-ink-500">
              눌러서 달력에서 고르기
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-lg bg-brand-50 px-2.5 py-1.5 text-[12px] font-extrabold text-brand-600">
            {nights}박 {nights + 1}일
          </span>
        </button>
      </Block>

      <DateRangeSheet
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={value.startDate}
        endDate={value.endDate}
        onApply={(startDate, endDate) => patch({ startDate, endDate })}
      />

      <Block step={stepOffset + 2} accent="sea" title="어떻게 이동하세요?">
        <div className="flex gap-2">
          {TRANSPORT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => patch({ transport: option.id })}
              className={cn(
                'pressable flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3.5 text-[13.5px] font-bold transition',
                value.transport === option.id
                  ? 'border-brand-500 bg-brand-50 text-brand-600'
                  : 'border-ink-200 text-ink-500',
              )}
            >
              <Icon name={option.icon} size={17} />
              {option.label}
            </button>
          ))}
        </div>
        {value.transport === 'transit' && hubs.length > 0 && (
          <div className="mt-3.5">
            <p className="mb-2 text-[12.5px] font-extrabold text-ink-900">어디로 도착하세요?</p>
            <div className="flex flex-wrap gap-1.5">
              {hubs.map((hub) => (
                <Chip
                  key={hub.id}
                  active={value.arrivalHub === hub.id}
                  onClick={() => patch({ arrivalHub: value.arrivalHub === hub.id ? undefined : hub.id })}
                >
                  {hub.name}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </Block>

      <Block step={stepOffset + 3} accent="forest" title="누구와 함께 가세요?">
        <div className="flex flex-wrap gap-1.5">
          {COMPANION_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              active={value.companion === option.id}
              onClick={() => patch({ companion: option.id })}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </Block>

      <Block step={stepOffset + 4} accent="coral" title="어떤 걸 더 넣을까요?">
        <div className="flex flex-wrap gap-1.5">
          {THEME_OPTIONS.map((theme) => (
            <Chip
              key={theme}
              size="sm"
              active={value.themes.includes(theme)}
              onClick={() => toggleTheme(theme)}
            >
              {theme}
            </Chip>
          ))}
        </div>
      </Block>

      <Block step={stepOffset + 5} accent="night" title="하루 일정은 얼마나 빡빡하게?">
        <div className="flex gap-2">
          {PACE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => patch({ pace: option.id })}
              className={cn(
                'pressable flex-1 rounded-2xl border py-3 transition',
                value.pace === option.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200',
              )}
            >
              <p
                className={cn(
                  'text-[13px] font-extrabold',
                  value.pace === option.id ? 'text-brand-600' : 'text-ink-700',
                )}
              >
                {option.label}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-500">{option.sub}</p>
            </button>
          ))}
        </div>
      </Block>
    </>
  )
}

/**
 * 조건 한 칸. 번호와 색 머리띠를 달아 어디까지 골랐는지 눈으로 세어집니다.
 * (예전엔 흰 카드 다섯 장이 연달아 있어 경계가 안 보였습니다)
 */
function Block({
  step,
  accent,
  title,
  desc,
  children,
}: {
  step: number
  accent: CardAccent
  title: string
  desc?: string
  children: ReactNode
}) {
  return (
    <section className="px-5 pt-3.5">
      <CardSection step={step} accent={accent} title={title} desc={desc}>
        {children}
      </CardSection>
    </section>
  )
}
