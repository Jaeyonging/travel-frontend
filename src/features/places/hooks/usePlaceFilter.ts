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

const SORTERS: Record<SortKey, (a: Place, b: Place) => number> = {
  // 시군끼리 붙여 놓아야 목록을 시군 묶음으로 끊어 보여줄 수 있습니다
  city: (a, b) => a.city.localeCompare(b.city, 'ko') || a.name.localeCompare(b.name, 'ko'),
  name: (a, b) => a.name.localeCompare(b.name, 'ko'),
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

  const result = useMemo(() => {
    const filtered = places.filter(
      (p) =>
        (regionId === 'all' || p.regionId === regionId) &&
        (city === 'all' || p.city === city) &&
        (category === 'all' || p.category === category) &&
        (!petOnly || p.pet) &&
        matchesQuery(p, query),
    )
    return [...filtered].sort(SORTERS[sort])
  }, [places, regionId, city, category, petOnly, query, sort])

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
