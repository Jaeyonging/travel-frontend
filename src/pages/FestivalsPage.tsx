import { useMemo, useState } from 'react'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { TopBar } from '@/components/layout'
import { Chip, EmptyState, FestivalTags } from '@/components/ui'
import { FestivalDetailSheet, FESTIVAL_SCENES } from '@/features/home'
import { festivalStatus, formatFestivalPeriod, groupFestivals } from '@/lib/festival'
import { useCatalog } from '@/store'
import type { Festival } from '@/types'

type Tab = 'all' | 'open' | 'upcoming'

const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'open', label: '진행 중' },
  { id: 'upcoming', label: '곧 열려요' },
]

/**
 * 축제 모아보기 — 곧 끝나는 순으로 세웁니다.
 * 여행 날짜를 아직 안 정한 사람에게는 '언제 시작하는지'보다 '언제까지 갈 수 있는지'가 먼저 필요합니다.
 */
export default function FestivalsPage() {
  const { festivals } = useCatalog()
  const [tab, setTab] = useState<Tab>('all')
  const [detail, setDetail] = useState<{ festival: Festival; index: number } | null>(null)

  /*
   * 진행 중과 예정을 나눠서 보여줍니다.
   * 한 목록에 섞으면 '마감 D-3' 바로 밑에 'D-2 오픈'이 오는 식이라,
   * 기준이 다른 숫자가 오르내려서 정렬이 고장 난 것처럼 읽혔습니다.
   */
  const groups = useMemo(() => groupFestivals(festivals), [festivals])
  const counts = useMemo(
    () => ({
      all: groups.reduce((n, g) => n + g.items.length, 0),
      open: groups.find((g) => g.key === 'open')?.items.length ?? 0,
      upcoming: groups.find((g) => g.key === 'upcoming')?.items.length ?? 0,
    }),
    [groups],
  )
  const shown = tab === 'all' ? groups : groups.filter((g) => g.key === tab)

  return (
    <div className="pb-6">
      <TopBar title="강원도 축제" back />

      {/* 목록이 길어서 스크롤 중에도 탭이 보여야 합니다. TopBar(h-14) 바로 아래에 붙입니다 */}
      <div className="glass-bar no-scrollbar sticky top-14 z-20 flex gap-2 overflow-x-auto border-b border-ink-200 px-5 py-3">
        {TABS.map((t) => (
          <Chip key={t.id} size="sm" active={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            <span className={tab === t.id ? 'text-white/60' : 'text-ink-300'}>{counts[t.id]}</span>
          </Chip>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon="pin"
          title={tab === 'open' ? '지금 열리는 축제가 없어요' : '예정된 축제가 없어요'}
          description="공공데이터가 매일 갱신돼요. 다른 탭도 확인해 보세요."
        />
      ) : (
        shown.map((group) => (
          <section key={group.key} className="mt-6">
            <div className="flex items-baseline gap-2 px-5 pb-2.5">
              <h2 className="text-[17px] font-extrabold tracking-tight">{group.title}</h2>
              <span className="text-[12px] font-bold text-ink-300">{group.items.length}</span>
              <span className="ml-auto text-[11.5px] text-ink-300">{group.desc}</span>
            </div>
            <ul className="sheet mx-4 divide-y divide-ink-100">
              {group.items.map((festival, i) => (
                <li key={festival.id}>
                  <FestivalRow
                    festival={festival}
                    sceneIndex={i}
                    onClick={() => setDetail({ festival, index: i })}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <p className="mt-7 px-5 text-[11.5px] leading-relaxed text-ink-300">
        한국관광공사 국문 관광정보 서비스(TourAPI)의 행사정보를 매일 갱신해 보여드려요.
        일정과 장소는 주최 측 사정으로 바뀔 수 있어요.
      </p>

      <FestivalDetailSheet
        festival={detail?.festival ?? null}
        sceneIndex={detail?.index ?? 0}
        onClose={() => setDetail(null)}
      />
    </div>
  )
}

function FestivalRow({
  festival,
  sceneIndex,
  onClick,
}: {
  festival: Festival
  sceneIndex: number
  onClick: () => void
}) {
  const status = festivalStatus(festival)
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors duration-200 hover:bg-parchment active:bg-ink-50"
    >
      <Photo
        seed={festival.id}
        src={festival.image}
        alt={festival.title}
        width={320}
        kind={FESTIVAL_SCENES[sceneIndex % FESTIVAL_SCENES.length]}
        className="h-[76px] w-[76px] shrink-0 rounded-xl ring-1 ring-inset ring-ink-900/5 transition-transform duration-300 ease-spring group-hover:scale-[1.03]"
      />

      <div className="min-w-0 flex-1">
        {status && <FestivalTags status={status} />}
        <p className="mt-1 line-clamp-1 text-[15px] font-bold tracking-tight">{festival.title}</p>
        <p className="mt-1 line-clamp-1 text-[12px] text-ink-500">{formatFestivalPeriod(festival)}</p>
        <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-500">
          {festival.city}
          <span className="mx-1 text-ink-200">·</span>
          {festival.place}
        </p>
      </div>

      <Icon name="chevron-right" size={18} className="shrink-0 text-ink-300" />
    </button>
  )
}
