import { useMemo, useState, type ReactNode } from 'react'
import Icon, { type IconName } from '@/components/icon'
import { Button, CardSection, StatRow } from '@/components/ui'
import { TopBar } from '@/components/layout'
import { ErrorState, LoadingScreen, useToast } from '@/components/feedback'
import { useAsync } from '@/hooks/useAsync'
import { api } from '@/lib/api'
import { CATEGORY_META, COMPANION_LABEL, TRANSPORT_LABEL } from '@/lib/constants'
import { cn } from '@/lib/cn'
import type { CompanionType, Insights, InsightPlace, TransportMode } from '@/types'

/**
 * 강원 여행 인사이트 — 제안서의 B2G 확장.
 * 사용자가 링크를 분석하고 일정을 만들며 쌓인 기록을 개인 정보 없이 모아
 * 강원관광재단·시군 관광과·로컬 사업자가 수요를 볼 수 있게 한다.
 * 막대는 한 가지 의미(많고 적음)라 숲색 한 색만 쓰고, 모든 차트에 표 보기를 둔다.
 */
export default function InsightsPage() {
  const toast = useToast()
  const insights = useAsync<Insights>(() => api.getInsights(), [])
  const [cityMeasure, setCityMeasure] = useState<'tripPicks' | 'linkMentions'>('tripPicks')

  const data = insights.data

  const cityRows = useMemo(() => {
    if (!data) return []
    return [...data.cities]
      .sort((a, b) => b[cityMeasure] - a[cityMeasure] || a.city.localeCompare(b.city, 'ko'))
      .map((c) => ({ key: c.city, label: c.city, value: c[cityMeasure], valueLabel: `${c[cityMeasure]}곳` }))
  }, [data, cityMeasure])

  // 상위 두 시군에 얼마나 몰렸는지 — 제안서의 '인기 시군 쏠림 → 숨은 시군 분산' 을 숫자로
  const concentration = useMemo(() => {
    const total = cityRows.reduce((sum, r) => sum + r.value, 0)
    if (total === 0 || cityRows.length < 2) return null
    const top = cityRows[0].value + cityRows[1].value
    return { names: `${cityRows[0].label}·${cityRows[1].label}`, share: Math.round((top / total) * 100) }
  }, [cityRows])

  if (insights.isError) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBar title="강원 여행 인사이트" back />
        <ErrorState full error={insights.error} onRetry={() => window.location.reload()} />
      </div>
    )
  }
  if (!data) return <LoadingScreen title="쌓인 기록을 모으고 있어요" steps={['집계하는 중']} current={0} />

  const placeRows = (list: InsightPlace[], unit: string, withRate = false) =>
    list.map((p) => ({
      key: p.id,
      label: p.name,
      sub: `${p.city} · ${CATEGORY_META[p.category]?.label ?? ''}`,
      value: p.count,
      valueLabel: withRate && p.rate !== undefined ? `${p.count}${unit} · ${p.rate}%` : `${p.count}${unit}`,
    }))

  const downloadCsv = () => {
    const lines: (string | number)[][] = [
      ['강원 여행 인사이트', `기준 ${data.generatedAt}`],
      ['분석한 링크', data.totals.links, '만든 일정', data.totals.trips, '일정에 고른 장소', data.totals.picks],
      [],
      ['링크에서 많이 찾은 장소', '시군', '분류', '링크 수'],
      ...data.snsPlaces.map((p) => [p.name, p.city, CATEGORY_META[p.category]?.label ?? '', p.count]),
      [],
      ['일정에 많이 담긴 장소', '시군', '분류', '일정 수', '전체 일정 대비 %'],
      ...data.tripPlaces.map((p) => [p.name, p.city, CATEGORY_META[p.category]?.label ?? '', p.count, p.rate ?? '']),
      [],
      ['시군', '일정에 고른 장소', '링크에서 언급'],
      ...data.cities.map((c) => [c.city, c.tripPicks, c.linkMentions]),
      [],
      ['권역', '일정 수', '고른 취향'],
      ...data.regionThemes.map((r) => [r.regionName, r.trips, r.themes.map((t) => `${t.theme} ${t.count}`).join(' / ')]),
      [],
      ['달', '떠나는 일정', '분석한 링크'],
      ...data.months.map((m) => [m.month, m.trips, m.links]),
    ]
    const csv = lines.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    try {
      const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `gangwon-insights-${data.generatedAt.slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast('이 환경에서는 파일을 받을 수 없어요. 브라우저에서 열어 주세요.', 'warn')
    }
  }

  const empty = `아직 ${data.minCount}건 이상 모인 장소가 없어요`

  return (
    <div className="pb-10">
      <TopBar title="강원 여행 인사이트" back />

      <section className="px-5 pt-4">
        <div className="surface p-5">
          <p className="text-[11.5px] font-bold text-brand-500">지자체 · 관광재단 · 로컬 사업자용</p>
          <h1 className="mt-1.5 text-[20px] font-extrabold leading-snug tracking-tight">
            사람들은 강원도 어디를 보고,
            <br />
            어디로 떠나나요?
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-500">
            강원 플랜잇에서 링크를 분석하고 일정을 만들며 쌓인 기록을 개인 정보 없이 모았어요. 장소 순위는 {data.minCount}건 이상
            모인 곳만 보여줘요.
          </p>
          <p className="mt-2 text-[11.5px] text-ink-300">기준 {data.generatedAt} · 데이터가 쌓일수록 정확해져요</p>
        </div>
      </section>

      <section className="px-5 pt-4">
        <StatRow
          stats={[
            { label: '분석한 링크', value: `${data.totals.links}건` },
            { label: '만든 일정', value: `${data.totals.trips}건` },
            { label: '일정에 고른 곳', value: `${data.totals.picks}곳` },
          ]}
        />
      </section>

      <ChartCard
        icon="play"
        title="링크에서 많이 찾은 장소"
        desc="유튜브·블로그 링크 분석에서 여러 번 나온 곳"
        table={<DataTable head={['장소', '시군', '링크 수']} rows={data.snsPlaces.map((p) => [p.name, p.city, p.count])} />}
      >
        <BarList rows={placeRows(data.snsPlaces, '개 링크')} empty={empty} />
      </ChartCard>

      <ChartCard
        icon="bookmark"
        title="일정에 많이 담긴 장소"
        desc="사용자가 직접 고른 곳만 (주변 추천 제외) · 전체 일정 대비 %"
        table={<DataTable head={['장소', '시군', '일정 수', '%']} rows={data.tripPlaces.map((p) => [p.name, p.city, p.count, p.rate ?? 0])} />}
      >
        <BarList rows={placeRows(data.tripPlaces, '개 일정', true)} empty={empty} />
      </ChartCard>

      {/* 시군 차트의 기준 전환 — 차트 카드 안이 아니라 카드 위 한 줄에 둔다 */}
      <div className="flex items-center justify-between gap-2 px-5 pt-6">
        <p className="text-[12.5px] font-bold text-ink-700">시군 기준</p>
        <div className="flex rounded-lg bg-white p-[3px] ring-1 ring-inset ring-ink-200">
          {([
            ['tripPicks', '일정에 고른 곳'],
            ['linkMentions', '링크에서 언급'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCityMeasure(key)}
              aria-pressed={cityMeasure === key}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11.5px] font-bold transition-colors duration-200',
                cityMeasure === key ? 'bg-brand-500 text-white' : 'text-ink-500',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ChartCard
        icon="pin"
        title="시군별 관심"
        desc={concentration ? `${concentration.names}에 ${concentration.share}%가 몰려 있어요` : '강원 18개 시군'}
        table={
          <DataTable head={['시군', '일정에 고른 곳', '링크에서 언급']} rows={data.cities.map((c) => [c.city, c.tripPicks, c.linkMentions])} />
        }
        tight
      >
        <BarList rows={cityRows.filter((r) => r.value > 0)} empty="아직 모인 기록이 없어요" compact />
        {/* 0인 시군을 한 줄씩 늘어놓으면 '어디에 몰렸는지'가 묻힌다. 이름만 모아 한 줄로 — 분산이 필요한 곳이 여기다 */}
        {cityRows.some((r) => r.value === 0) && (
          <p className="border-t border-ink-100 px-4 py-3 text-[12px] leading-relaxed text-ink-500">
            <span className="font-bold text-ink-700">아직 기록이 없는 시군 {cityRows.filter((r) => r.value === 0).length}곳</span>
            <br />
            {cityRows.filter((r) => r.value === 0).map((r) => r.label).join(' · ')}
          </p>
        )}
      </ChartCard>

      <ChartCard
        icon="clock"
        title="떠나는 달"
        desc="일정의 출발 달 기준 — 계절별 수요"
        table={<DataTable head={['달', '떠나는 일정', '분석한 링크']} rows={data.months.map((m) => [m.month, m.trips, m.links])} />}
      >
        <MonthColumns months={data.months} />
      </ChartCard>

      <ChartCard
        icon="sparkle"
        title="권역별 인기 취향"
        desc="일정 만들 때 고른 취향(바다·카페 등)"
        table={
          <DataTable
            head={['권역', '일정 수', '고른 취향']}
            rows={data.regionThemes.map((r) => [r.regionName, r.trips, r.themes.map((t) => `${t.theme} ${t.count}`).join(', ') || '-'])}
          />
        }
      >
        <ul className="divide-y divide-ink-100">
          {data.regionThemes.map((r) => (
            <li key={r.regionId} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-bold">{r.regionName}</span>
                <span className="text-[12px] tabular-nums text-ink-500">일정 {r.trips}건</span>
              </div>
              {r.themes.length ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.themes.slice(0, 5).map((t) => (
                    <span key={t.theme} className="rounded-lg bg-white px-2 py-1 text-[12px] font-semibold text-ink-700 ring-1 ring-inset ring-ink-200">
                      {t.theme} <span className="tabular-nums text-ink-500">{t.count}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[12px] text-ink-300">아직 모인 취향이 없어요</p>
              )}
            </li>
          ))}
        </ul>
      </ChartCard>

      <ChartCard
        icon="user"
        title="누구와, 어떻게"
        desc="동행 유형과 이동수단"
        table={
          <DataTable
            head={['구분', '항목', '일정 수']}
            rows={[
              ...data.companions.map((c) => ['동행', COMPANION_LABEL[c.key as CompanionType] ?? c.key, c.count]),
              ...data.transports.map((t) => ['이동', TRANSPORT_LABEL[t.key as TransportMode] ?? t.key, t.count]),
            ]}
          />
        }
      >
        <p className="px-4 pt-3 text-[11.5px] font-bold text-ink-500">동행</p>
        <BarList
          compact
          rows={data.companions.map((c) => ({ key: c.key, label: COMPANION_LABEL[c.key as CompanionType] ?? c.key, value: c.count, valueLabel: `${c.count}건` }))}
          empty="아직 모인 기록이 없어요"
        />
        <p className="border-t border-ink-100 px-4 pt-3 text-[11.5px] font-bold text-ink-500">이동수단</p>
        <BarList
          compact
          rows={data.transports.map((t) => ({ key: t.key, label: TRANSPORT_LABEL[t.key as TransportMode] ?? t.key, value: t.count, valueLabel: `${t.count}건` }))}
          empty="아직 모인 기록이 없어요"
        />
      </ChartCard>

      <section className="px-5 pt-6">
        <Button variant="outline" size="lg" full onClick={downloadCsv}>
          <Icon name="chart" size={17} strokeWidth={2.2} />
          표 전체를 CSV로 받기
        </Button>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-300">
          수치는 강원 플랜잇 사용 기록만으로 계산해 전체 관광객 수요와 다를 수 있어요. 기관 협력 문의는 MY &gt; 문의로 연락 주세요.
        </p>
      </section>
    </div>
  )
}

interface BarRow {
  key: string
  label: string
  sub?: string
  value: number
  valueLabel: string
}

/** 카드 머리글 + 막대/표 전환 */
function ChartCard({
  icon,
  title,
  desc,
  table,
  children,
  tight = false,
}: {
  icon: IconName
  title: string
  desc: string
  table: ReactNode
  children: ReactNode
  /** 바로 위에 기준 전환 줄이 붙어 있을 때 위 여백을 줄인다 */
  tight?: boolean
}) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className={cn('px-5', tight ? 'pt-2' : 'pt-4')}>
      <CardSection
        icon={icon}
        title={title}
        desc={desc}
        bare
        right={
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            aria-pressed={asTable}
            className="pressable shrink-0 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold text-ink-700 ring-1 ring-inset ring-ink-200"
          >
            {asTable ? '막대로' : '표로'}
          </button>
        }
      >
        {asTable ? table : children}
      </CardSection>
    </section>
  )
}

/**
 * 가로 막대 순위. 한 가지 의미라 숲색 한 색, 4px 둥근 끝·기준선 쪽은 각지게.
 * 값은 오른쪽 열에 늘 보이고, 누르거나 가리키면 그 줄이 떠올라 반응한다.
 */
function BarList({ rows, empty, compact = false }: { rows: BarRow[]; empty: string; compact?: boolean }) {
  const [active, setActive] = useState<string | null>(null)
  if (!rows.length) return <p className="px-4 py-6 text-center text-[12.5px] text-ink-500">{empty}</p>
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ol className={compact ? 'py-1' : 'divide-y divide-ink-100'}>
      {rows.map((row, i) => {
        const on = active === row.key
        return (
          <li
            key={row.key}
            tabIndex={0}
            aria-label={`${row.label} ${row.valueLabel}`}
            onPointerEnter={() => setActive(row.key)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(row.key)}
            onBlur={() => setActive(null)}
            className={cn('px-4 outline-none transition-colors duration-150', compact ? 'py-1.5' : 'py-2.5', on && 'bg-ink-50')}
          >
            {compact ? (
              <div className="flex items-center gap-2">
                <span className="w-[74px] shrink-0 truncate text-[12.5px] font-semibold text-ink-700">{row.label}</span>
                <Bar value={row.value} max={max} />
                <span className="w-[52px] shrink-0 text-right text-[12px] font-semibold tabular-nums text-ink-700">{row.valueLabel}</span>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="w-5 shrink-0 text-[11.5px] font-bold tabular-nums text-ink-300">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-ink-900">{row.label}</span>
                  {row.sub && <span className="shrink-0 text-[11.5px] text-ink-500">{row.sub}</span>}
                </div>
                <div className="mt-1.5 flex items-center gap-2 pl-7">
                  <Bar value={row.value} max={max} />
                  <span className="w-[92px] shrink-0 text-right text-[12px] font-semibold tabular-nums text-ink-700">{row.valueLabel}</span>
                </div>
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/*
 * 막대 색. 앱의 숲색(brand-400 #3f7a63)은 채도가 낮아 막대로 깔면 회색처럼 읽힌다는 검증 결과가 나와
 * (dataviz validate_palette: chroma 0.073 < 0.1) 같은 초록 계열에서 기준을 넘는 가장 가까운 단계를 쓴다.
 * #2e8560 — 밝기 대역·채도·흰 바탕 대비 3:1 모두 통과
 */
const BAR_COLOR = '#2e8560'

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2.5 min-w-0 flex-1">
      {value > 0 && (
        <div
          className="h-full rounded-r-[4px]"
          style={{ width: `${Math.max((value / max) * 100, 2)}%`, background: BAR_COLOR }}
        />
      )}
    </div>
  )
}

/** 달별 세로 막대 — 값은 막대 위, 달은 아래 */
function MonthColumns({ months }: { months: Insights['months'] }) {
  const [active, setActive] = useState<string | null>(null)
  if (!months.length) return <p className="px-4 py-6 text-center text-[12.5px] text-ink-500">아직 모인 기록이 없어요</p>
  const max = Math.max(1, ...months.map((m) => m.trips))
  const PLOT = 110
  return (
    <div className="px-4 pb-3 pt-4">
      <div className="flex items-end gap-2 border-b border-ink-200" style={{ height: PLOT + 20 }}>
        {months.map((m) => (
          <div
            key={m.month}
            tabIndex={0}
            aria-label={`${m.month} 떠나는 일정 ${m.trips}건`}
            onPointerEnter={() => setActive(m.month)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(m.month)}
            onBlur={() => setActive(null)}
            className="flex flex-1 flex-col items-center justify-end outline-none"
          >
            <span className={cn('mb-1 text-[11px] font-semibold tabular-nums', active === m.month ? 'text-ink-900' : 'text-ink-500')}>
              {m.trips}
            </span>
            <div
              className={cn('w-full max-w-[24px] rounded-t-[4px] transition-opacity', active && active !== m.month && 'opacity-50')}
              style={{ height: Math.round((m.trips / max) * PLOT), minHeight: m.trips ? 2 : 0, background: BAR_COLOR }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {months.map((m) => (
          <span key={m.month} className="flex-1 text-center text-[10.5px] text-ink-500">
            {Number(m.month.slice(5))}월
          </span>
        ))}
      </div>
    </div>
  )
}

/** 모든 차트의 표 보기 — 색 없이 값을 그대로 읽는 대안 */
function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  if (!rows.length) return <p className="px-4 py-6 text-center text-[12.5px] text-ink-500">아직 모인 기록이 없어요</p>
  const numeric = head.map((_, i) => rows.every((r) => typeof r[i] === 'number'))
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-ink-100 text-ink-500">
            {head.map((h, i) => (
              <th key={h} className={cn('whitespace-nowrap px-4 py-2 font-semibold', numeric[i] ? 'text-right' : 'text-left')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-ink-100 last:border-0">
              {row.map((cell, c) => (
                <td key={c} className={cn('px-4 py-2 text-ink-900', numeric[c] ? 'text-right tabular-nums' : 'text-left')}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
