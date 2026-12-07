import type { Itinerary, Place } from '@/types'

/**
 * 예상 경비 — 어림값이다. 실제 요금 자료가 있는 것은 시외버스·열차 요금뿐이고,
 * 나머지(기름값·식비·숙박)는 흔한 값의 범위로 잡는다. 입장료·통행료는 자료가 없어 뺀다.
 */
const PEOPLE: Record<string, number> = { solo: 1, couple: 2, family: 4, friends: 3, pet: 2 }
const FUEL_KM_PER_L = 12
const FUEL_WON_PER_L = 1700
const MEAL = [12000, 20000] // 한 끼 1인
const CAFE = [6000, 9000] // 카페 1인
const ROOM = [80000, 160000] // 1박 1실(2인 기준)
const CITY_BUS = 1700 // 시내버스 1인

export interface CostPart {
  label: string
  low: number
  high: number
  note?: string
}
export interface TripCost {
  people: number
  low: number
  high: number
  parts: CostPart[]
}

const round = (n: number) => Math.round(n / 1000) * 1000

export function estimateTripCost(itinerary: Itinerary, getPlace: (id: string) => Place | undefined): TripCost {
  const people = PEOPLE[itinerary.companion] ?? 2
  const days = itinerary.days.length
  const items = itinerary.days.flatMap((d) => d.items)
  const parts: CostPart[] = []

  // 교통
  if (itinerary.transport === 'car') {
    const fuel = (itinerary.summary.totalDistanceKm / FUEL_KM_PER_L) * FUEL_WON_PER_L
    parts.push({ label: '기름값', low: round(fuel * 0.85), high: round(fuel * 1.2), note: `${Math.round(itinerary.summary.totalDistanceKm)}km · 통행료 별도` })
  } else {
    let low = 0
    let high = 0
    for (const item of items) {
      const move = item.moveFromPrev
      if (!move || move.mode !== 'transit') continue
      const fares = (move.transit?.legs ?? []).map((l) => l.fare).filter((f): f is number => Boolean(f))
      if (fares.length) {
        low += Math.min(...fares) * people
        high += Math.max(...fares) * people
      } else {
        // 시내 구간: 버스를 타면 1인 요금, 택시를 타면 한 대 요금
        low += CITY_BUS * people
        high += move.transit?.taxi?.fare ?? CITY_BUS * people
      }
    }
    const back = itinerary.summary.arrival
    if (back?.returnMinutes !== undefined) {
      low += CITY_BUS * people
      high += back.returnTaxiFare ?? CITY_BUS * people
    }
    parts.push({ label: '교통비', low: round(low), high: round(high), note: '버스만 탈 때 ~ 시내를 택시로 다닐 때' })
  }

  // 식비: 일정에 든 식당 수와 하루 두 끼 중 큰 쪽 + 카페
  const foods = items.filter((i) => getPlace(i.placeId)?.category === 'food').length
  const cafes = items.filter((i) => getPlace(i.placeId)?.category === 'cafe').length
  const meals = Math.max(foods, days * 2)
  parts.push({
    label: '식비',
    low: round((meals * MEAL[0] + cafes * CAFE[0]) * people),
    high: round((meals * MEAL[1] + cafes * CAFE[1]) * people),
    note: `${meals}끼${cafes ? ` · 카페 ${cafes}곳` : ''}`,
  })

  // 숙박
  const nights = days - 1
  if (nights > 0) {
    const rooms = Math.ceil(people / 2)
    parts.push({ label: '숙박', low: nights * rooms * ROOM[0], high: nights * rooms * ROOM[1], note: `${nights}박 · 방 ${rooms}개` })
  }

  return { people, low: parts.reduce((a, p) => a + p.low, 0), high: parts.reduce((a, p) => a + p.high, 0), parts }
}

/** 12만, 3.5만 처럼 만 원 단위로 */
export const manWon = (n: number) => {
  const man = n / 10000
  return `${man >= 10 ? Math.round(man) : Math.round(man * 10) / 10}만`
}
