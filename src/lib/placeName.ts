/*
 * 관광공사 데이터의 장소 이름에는 대괄호 꼬리표가 붙어 있습니다.
 *   [해파랑길] 41코스 / [백년가게]동승춘 / 강원 영월 김삿갓면 [슬로시티]
 * 카드처럼 한 줄만 보이는 자리에서는 꼬리표만 보이고 정작 이름이 잘리므로,
 * 꼬리표는 작은 라벨로 떼어내고 이름만 제목으로 씁니다.
 */

const LEAD_LABEL = /^\[([^\]]{1,24})\]\s*/
const TRAIL_LABEL = /\s*\[([^\]]{1,24})\]$/

export interface PlaceNameParts {
  /** 대괄호 꼬리표 (예: 해파랑길, 백년가게) */
  label?: string
  /** 꼬리표를 뗀 이름 */
  name: string
}

/** 이름을 꼬리표 + 이름으로 나눈다 (꼬리표가 없으면 이름만) */
export function splitPlaceName(raw: string): PlaceNameParts {
  const value = (raw ?? '').trim()

  const lead = value.match(LEAD_LABEL)
  if (lead) {
    const rest = value.slice(lead[0].length).trim()
    if (rest) return { label: lead[1].trim(), name: rest }
  }

  const trail = value.match(TRAIL_LABEL)
  if (trail) {
    const rest = value.slice(0, value.length - trail[0].length).trim()
    if (rest) return { label: trail[1].trim(), name: rest }
  }

  return { name: value }
}

/**
 * 라벨을 따로 둘 자리가 없는 곳(지도 라벨, 좁은 칩)용 한 줄 이름.
 * 순서는 원본 그대로 두고 대괄호만 벗깁니다 — 꼬리표가 뒤에 붙은 이름도 자연스럽게 읽히도록.
 */
export function placeTitle(raw: string): string {
  return (raw ?? '')
    .replace(/[[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
