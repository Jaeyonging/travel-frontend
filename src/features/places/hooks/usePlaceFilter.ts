import { useMemo, useState } from 'react'
import type { Place, PlaceCategory } from '@/types'

export type CategoryFilter = PlaceCategory | 'all'
export type SortKey = 'city' | 'name' | 'sns'

export interface PlaceFilterState {
  query: string
  setQuery: (v: string) => void
  regionId: string
  setRegionId: (v: string) => void
  /** 시군 이름. 'all'이면 권역 전체 */
  city: string
  setCity: (v: string) => void
  category: CategoryFilter
  setCategory: (v: CategoryFilter) => void
  /** 반려동물 동반 가능한 곳만 (관광공사 반려동물 동반여행 정보) */
  petOnly: boolean
  setPetOnly: (v: boolean) => void
  sort: SortKey
  setSort: (v: SortKey) => void
  result: Place[]
}

/** 이름 정렬에서는 앞의 "(주)", "(구)", "[강릉 바우길 3구간]" 같은 머리말을 떼고 봅니다 (괄호가 가나다보다 앞서는 문제) */
const stripHead = (name: string) => name.replace(/^((\([^)]*\)|\[[^\]]*\])\s*)+/, '')
/*
 * 카탈로그가 5천 곳이 넘어 정렬 비교가 수만 번 일어난다.
 * 비교할 때마다 정규식을 돌리고 localeCompare(…, 'ko') 를 부르면 탐색 화면을 열 때 0.5초 넘게 멈췄다 —
 * 머리말을 뗀 이름은 장소마다 한 번만 만들고, 비교는 미리 만든 Collator 하나로 한다.
 */
const collator = new Intl.Collator('ko')
const nameKeys = new WeakMap<Place, string>()
const sortName = (p: Place) => {
  let k = nameKeys.get(p)
  if (k === undefined) nameKeys.set(p, (k = stripHead(p.name)))
  return k
}
const byName = (a: Place, b: Place) => collator.compare(sortName(a), sortName(b))
/** 시군 안에서는 링크에 많이 나온 곳 → 관광지 → 이름순. 첫 줄에 대표 명소가 오도록 */
const byAppeal = (a: Place, b: Place) =>
  (b.popularity ?? 0) - (a.popularity ?? 0) ||
  (b.category === 'attraction' ? 1 : 0) - (a.category === 'attraction' ? 1 : 0) ||
  byName(a, b)

const SORTERS: Record<SortKey, (a: Place, b: Place) => number> = {
  // 시군끼리 붙여 놓아야 목록을 시군 묶음으로 끊어 보여줄 수 있습니다
  city: (a, b) => (a.city === b.city ? 0 : collator.compare(a.city, b.city)) || byAppeal(a, b),
  name: byName,
  sns: (a, b) => (b.source === 'sns' ? 1 : 0) - (a.source === 'sns' ? 1 : 0),
}

function matchesQuery(place: Place, query: string) {
  const q = query.trim()
  if (!q) return true
  return (
    place.name.includes(q) ||
    place.city.includes(q) ||
    place.tags.some((tag) => tag.includes(q))
  )
}

/** 탐색 화면의 검색·필터·정렬 상태를 캡슐화 */
export function usePlaceFilter(places: Place[], initialRegionId = 'east-coast'): PlaceFilterState {
  const [query, setQuery] = useState('')
  const [regionId, setRegionIdState] = useState(initialRegionId)
  const [city, setCity] = useState('all')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [petOnly, setPetOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('city')

  // 권역을 바꾸면 이전 권역의 시군 선택은 의미가 없으므로 함께 풀어줍니다
  const setRegionId = (next: string) => {
    setRegionIdState(next)
    setCity('all')
  }

  // 정렬은 카탈로그·정렬 기준이 바뀔 때만 한다. 검색어를 한 글자 칠 때마다 다시 정렬하지 않고 정렬된 목록에서 거르기만 한다
  const sorted = useMemo(() => [...places].sort(SORTERS[sort]), [places, sort])
  const result = useMemo(
    () =>
      sorted.filter(
        (p) =>
          (regionId === 'all' || p.regionId === regionId) &&
          (city === 'all' || p.city === city) &&
          (category === 'all' || p.category === category) &&
          (!petOnly || p.pet) &&
          matchesQuery(p, query),
      ),
    [sorted, regionId, city, category, petOnly, query],
  )

  return {
    query,
    setQuery,
    regionId,
    setRegionId,
    city,
    setCity,
    category,
    setCategory,
    petOnly,
    setPetOnly,
    sort,
    setSort,
    result,
  }
}
