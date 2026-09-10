import type { PlaceCategory, Verification } from '@/types'

/**
 * 분류마다 색을 하나씩 준다. 다만 한 곳에서 한 번만 쓴다 —
 * 예전엔 색 기둥(bar) + 사진 위 진한 배지(solid) + 칩 점(dot)으로 같은 걸 세 번 알려줘서
 * 목록이 시끄럽기만 하고 정작 어떤 곳인지는 안 읽혔다. 그 두 필드는 지웠다.
 * - dot: 목록 행과 필터 칩 앞머리 점 (hex — style로 넣기 때문에 클래스가 아니다)
 * - className: 옅은 배경 배지 (장소 상세 시트)
 */
export const CATEGORY_META: Record<
  PlaceCategory,
  { label: string; className: string; dot: string }
> = {
  attraction: {
    label: '관광지',
    className: 'bg-brand-50 text-brand-600',
    dot: '#3f7a63',
  },
  food: {
    label: '맛집',
    className: 'bg-coral-50 text-coral-600',
    dot: '#dc4350',
  },
  cafe: {
    label: '카페',
    className: 'bg-sand-100 text-sand-700',
    dot: '#a9803a',
  },
  culture: {
    label: '문화',
    className: 'bg-sea-50 text-sea-600',
    dot: '#1f6f8b',
  },
  stay: {
    label: '숙소',
    className: 'bg-night-50 text-night-600',
    dot: '#404b6d',
  },
}

export const CATEGORY_ORDER: PlaceCategory[] = [
  'attraction',
  'food',
  'cafe',
  'culture',
  'stay',
]

export const VERIFICATION_META: Record<
  Verification,
  { label: string; className: string; dot: string; help: string }
> = {
  confirmed: {
    label: '확정',
    className: 'bg-brand-50 text-brand-600',
    dot: 'bg-brand-500',
    help: '한국관광공사 OpenAPI에서 같은 장소를 찾았어요. 주소와 좌표까지 확인된 장소예요.',
  },
  likely: {
    label: '유력',
    className: 'bg-sand-100 text-sand-700',
    dot: 'bg-sand-500',
    help: '비슷한 이름의 장소가 조회됐어요. 주소가 맞는지 한 번만 확인해 주세요.',
  },
  needs_check: {
    label: '확인필요',
    className: 'bg-coral-50 text-coral-600',
    dot: 'bg-coral-500',
    help: '공공데이터에서 못 찾은 장소예요. SNS에만 있는 별칭일 수 있어요.',
  },
}

export const VERIFICATION_ORDER: Verification[] = ['confirmed', 'likely', 'needs_check']
