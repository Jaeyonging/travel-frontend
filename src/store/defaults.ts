import type { TripCondition } from '@/types'

/** 기기 날짜 기준 YYYY-MM-DD (UTC가 아니라 사용자가 있는 곳의 오늘) */
export function localDateString(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  return localDateString(new Date(y, m - 1, d + n))
}

/** 기본 여행 조건: 오늘부터 1박 2일 */
export function defaultCondition(): TripCondition {
  const today = localDateString(new Date())
  return {
    cities: ['강릉', '속초'],
    startDate: today,
    endDate: addDays(today, 1),
    transport: 'car',
    companion: 'couple',
    themes: ['카페', '바다', '맛집'],
    pace: 'normal',
  }
}

/** 저장돼 있던 조건의 날짜가 이미 지났으면 오늘 기준으로 옮긴다 (기간은 유지) */
export function bumpToToday(c: TripCondition | null | undefined): TripCondition {
  if (!c) return defaultCondition()
  const today = localDateString(new Date())
  if (!c.startDate || c.startDate >= today) return c
  const [sy, sm, sd] = c.startDate.split('-').map(Number)
  const [ey, em, ed] = (c.endDate || c.startDate).split('-').map(Number)
  const nights = Math.max(0, Math.round((new Date(ey, em - 1, ed).getTime() - new Date(sy, sm - 1, sd).getTime()) / 86400000))
  return { ...c, startDate: today, endDate: addDays(today, nights) }
}

export const DEFAULT_CONDITION: TripCondition = defaultCondition()
