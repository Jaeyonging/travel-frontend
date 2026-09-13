import type { Festival } from '@/types'

export type FestivalState = 'upcoming' | 'open' | 'closed'

export interface FestivalStatus {
  state: FestivalState
  /**
   * 남은 날. 열려 있으면 '마감까지', 아직 안 열었으면 '개막까지'다.
   * 기준이 상태마다 다르므로 숫자만 따로 쓰지 말고 항상 badge 와 함께 보여준다.
   */
  dday: number
  /**
   * 한 줄에 들어가는 단 하나의 상태 표시. '마감 D-3' / 'D-2 오픈' / '오늘 마감'.
   *
   * 예전엔 '마감 D-3'(종료까지)과 '2일 뒤 시작'(시작까지)을 한 줄에 같이 뒀는데,
   * 기준이 다른 숫자가 둘이라 '2일 뒤에 열려서 3일 뒤에 닫는다'를 머리로 계산해야 했다.
   * 지금은 상태에 맞는 숫자 하나만 쓴다. 정확한 날짜는 바로 아래 기간 줄에 있다.
   */
  badge: string
  /**
   * 상태 태그. '진행 중' / '진행 예정' / '종료'.
   * badge 와 나란히 두는 용도 — 이쪽은 숫자가 없어서 D-day 와 기준이 부딪히지 않는다.
   */
  stateLabel: string
  /** 마감이 코앞이라 빨갛게 알려야 하는 상태 (열려 있고 3일 이하) */
  urgent: boolean
}

const DAY = 24 * 60 * 60 * 1000

function parse(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

/** 'YYYY-MM-DD' → '10.14(수)' */
export function formatFestivalDay(iso: string) {
  const d = parse(iso)
  if (!d) return iso
  const week = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]
  return `${d.getMonth() + 1}.${d.getDate()}(${week})`
}

/** 'YYYY-MM-DD ~ YYYY-MM-DD' 를 요일까지 붙여 다시 씁니다 */
export function formatFestivalPeriod(festival: Festival) {
  if (festival.startDate && festival.endDate) {
    return `${formatFestivalDay(festival.startDate)} ~ ${formatFestivalDay(festival.endDate)}`
  }
  return festival.period
}

/**
 * 오늘을 기준으로 축제가 어떤 상태인지 계산합니다.
 *
 * 목록에는 이미 열린 축제와 아직 안 연 축제가 섞여 있는데, 기간만 봐서는
 * 지금 갈 수 있는지, 며칠 뒤에 닫는지가 안 읽힙니다.
 * 상태에 맞는 숫자 하나만 냅니다 — 열려 있으면 마감까지, 아직이면 개막까지.
 */
export function festivalStatus(festival: Festival): FestivalStatus | null {
  // start_date/end_date 가 없는 옛 데이터는 period 문자열에서 뽑아 씁니다
  const [fallbackStart, fallbackEnd] = festival.period.split('~').map((v) => v.trim())
  const start = parse(festival.startDate || fallbackStart || '')
  const end = parse(festival.endDate || fallbackEnd || '')
  if (!start || !end) return null

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // 아직 안 열린 축제는 개막까지, 열린 축제는 마감까지 센다
  const daysTo = (target: Date) => Math.round((target.getTime() - today.getTime()) / DAY)
  const untilEnd = daysTo(end)

  if (untilEnd < 0) {
    return { state: 'closed', dday: untilEnd, badge: '종료', stateLabel: '종료', urgent: false }
  }

  if (today < start) {
    const untilOpen = daysTo(start)
    return {
      state: 'upcoming',
      dday: untilOpen,
      badge: untilOpen === 1 ? '내일 오픈' : `D-${untilOpen} 오픈`,
      stateLabel: '진행 예정',
      urgent: false,
    }
  }
  return {
    state: 'open',
    dday: untilEnd,
    badge: untilEnd === 0 ? '오늘 마감' : `마감 D-${untilEnd}`,
    stateLabel: '진행 중',
    urgent: untilEnd <= 3,
  }
}

/** 축제 기간 ['YYYY-MM-DD', 'YYYY-MM-DD']. 옛 데이터는 period 문자열에서 뽑고, 모르면 null */
export function festivalRange(festival: Festival): [string, string] | null {
  const [fallbackStart, fallbackEnd] = festival.period.split('~').map((v) => v.trim())
  const start = festival.startDate || fallbackStart
  const end = festival.endDate || fallbackEnd
  return start && end ? [start, end] : null
}

/** 여행 날짜와 하루라도 겹치는지 */
export function overlapsDates(festival: Festival, startDate: string, endDate: string) {
  const range = festivalRange(festival)
  return Boolean(range && range[0] <= endDate && range[1] >= startDate)
}

/** 곧 끝나는 순. 종료일이 같으면 시작이 빠른 것부터 */
export function sortByClosingSoon(festivals: Festival[]) {
  const endOf = (f: Festival) => f.endDate || f.period.split('~')[1]?.trim() || '9999-12-31'
  const startOf = (f: Festival) => f.startDate || f.period.split('~')[0]?.trim() || '9999-12-31'
  return [...festivals].sort(
    (a, b) => endOf(a).localeCompare(endOf(b)) || startOf(a).localeCompare(startOf(b)),
  )
}

export interface FestivalGroup {
  key: 'open' | 'upcoming'
  title: string
  desc: string
  items: Festival[]
}

/**
 * 진행 중(마감 임박순)과 곧 열려요(개막 빠른순)로 나눠 돌려줍니다.
 * 두 덩어리를 섞으면 '마감 D-3' 다음에 'D-2 오픈'이 오는 식이라 숫자가 뒤죽박죽으로 읽힙니다.
 */
export function groupFestivals(festivals: Festival[]): FestivalGroup[] {
  const alive = festivals.filter((f) => (festivalStatus(f)?.state ?? 'open') !== 'closed')
  const open = sortByClosingSoon(alive.filter((f) => festivalStatus(f)?.state === 'open'))
  const upcoming = alive
    .filter((f) => festivalStatus(f)?.state === 'upcoming')
    .sort((a, b) => (festivalStatus(a)?.dday ?? 0) - (festivalStatus(b)?.dday ?? 0))

  return [
    { key: 'open', title: '지금 열리고 있어요', desc: '마감이 가까운 순', items: open },
    { key: 'upcoming', title: '곧 열려요', desc: '개막이 가까운 순', items: upcoming },
  ].filter((g) => g.items.length > 0) as FestivalGroup[]
}
