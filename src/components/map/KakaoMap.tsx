/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { approximateDistanceKm } from '@/lib/geo'
import { placeTitle } from '@/lib/placeName'
import MockMap, { type MockMapProps } from './MockMap'
import { KAKAO_MAP_KEY, loadKakaoMaps } from './kakaoLoader'

const DEFAULT_COLOR = '#00a388'
const CONNECTOR_FIT_KM = 40 // 전날 마지막 장소가 이 거리 안이면 범위에 함께 넣는다
const LABEL_MAX_LEVEL = 9 // 이 레벨(숫자가 클수록 축소)보다 넓게 보면 이름 라벨 숨김

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

// 원의 중심이 정확히 좌표에 오도록 0×0 래퍼 안에 절대 배치 (라벨 표시/숨김과 무관하게 위치 고정)
function markerHtml(opts: { text: string; color: string; label: string | null; active?: boolean; muted?: boolean }) {
  const { text, color, label, active, muted } = opts
  const size = muted ? 20 : active ? 30 : 26
  const bg = muted ? '#9aa3ad' : color
  const font = muted ? '700 9.5px/1' : '800 12px/1'
  return `
    <div style="position:relative;width:0;height:0;cursor:pointer">
      <div style="position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;
        border-radius:999px;background:${bg};color:#fff;display:grid;place-items:center;
        font:${font} Pretendard,system-ui;border:2.5px solid #fff;opacity:${muted ? 0.85 : 1};
        box-shadow:0 2px 8px rgba(0,0,0,.25)">${escapeHtml(text)}</div>
      ${label ? `<div data-label style="position:absolute;left:0;top:${size / 2 + 3}px;transform:translateX(-50%);
        padding:2px 6px;border-radius:6px;background:rgba(255,255,255,.94);white-space:nowrap;
        font:700 11px/1.2 Pretendard,system-ui;color:#1a1f27;box-shadow:0 1px 4px rgba(0,0,0,.15)">${escapeHtml(label)}</div>` : ''}
    </div>`
}

/**
 * 카카오맵 실지도 — 마커(번호·색)와 동선(폴리라인)을 그린다.
 * SDK 키가 없거나 로드에 실패하면 일러스트 목업 지도(MockMap)로 폴백.
 */
export default function KakaoMap(props: MockMapProps) {
  const { markers, route = false, paths, links, height = 420, showLabels = true, onSelect } = props
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<any>(null)
  const overlaysRef = useRef<any[]>([])
  const boundsRef = useRef<any>(null)
  const labelsRef = useRef<HTMLElement[]>([])
  const fitKeyRef = useRef<string>('') // 마지막으로 범위를 맞춘 장소 구성 — 같으면 사용자의 줌/위치를 유지
  const [failed, setFailed] = useState(!KAKAO_MAP_KEY)
  const [ready, setReady] = useState(false) // 지도 객체가 만들어진 뒤에야 마커를 그릴 수 있다

  // SDK 로드 + 지도 생성 (1회)
  useEffect(() => {
    if (failed) return
    let cancelled = false
    loadKakaoMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current || mapRef.current) return
        const first = markers[0]?.place
        mapRef.current = new maps.Map(containerRef.current, {
          center: new maps.LatLng(first?.lat ?? 37.75, first?.lng ?? 128.6),
          level: 7,
        })
        setReady(true)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed])

  // 마커/동선 그리기 — 데이터가 바뀔 때마다 다시
  useEffect(() => {
    const maps = window.kakao?.maps
    const map = mapRef.current
    if (failed || !ready || !maps || !map) return

    overlaysRef.current.forEach((o) => o.setMap(null))
    overlaysRef.current = []
    labelsRef.current = []
    if (!markers.length) return

    const bounds = new maps.LatLngBounds()
    const path: any[] = []
    const active = markers.filter((m) => !m.muted) // path/paths 인덱스와 맞는 배열

    markers.forEach(({ place, index, color, active, muted, label }) => {
      const pos = new maps.LatLng(place.lat, place.lng)
      if (!muted) {
        bounds.extend(pos)
        path.push(pos)
      }

      const el = document.createElement('div')
      el.innerHTML = markerHtml({
        text: muted ? label ?? '' : String(index ?? ''),
        color: color ?? DEFAULT_COLOR,
        label: showLabels && !muted ? placeTitle(place.name) : null,
        active,
        muted,
      })
      const labelEl = el.querySelector<HTMLElement>('[data-label]')
      if (labelEl) labelsRef.current.push(labelEl)
      if (onSelect) el.addEventListener('click', () => onSelect(place.id))
      const overlay = new maps.CustomOverlay({
        position: pos, content: el, xAnchor: 0, yAnchor: 0, zIndex: muted ? 1 : active ? 3 : 2,
      })
      overlay.setMap(map)
      overlaysRef.current.push(overlay)
    })

    // 보조 선 — ghost(다른 Day 동선)는 회색 실선, connector(전날 마지막 → 오늘 첫 장소)는 오늘 색 점선.
    // 실도로 경로가 있으면 그대로, 없으면 직선.
    for (const link of links ?? []) {
      const seg =
        link.path && link.path.length > 1
          ? link.path.map(([lat, lng]) => new maps.LatLng(lat, lng))
          : [new maps.LatLng(link.from.lat, link.from.lng), new maps.LatLng(link.to.lat, link.to.lng)]
      const ghost = link.style === 'ghost'
      const line = new maps.Polyline({
        path: seg,
        strokeWeight: ghost ? 4 : 4,
        strokeColor: ghost ? '#b3bac2' : link.color ?? DEFAULT_COLOR,
        strokeOpacity: ghost ? 0.7 : 0.75,
        strokeStyle: ghost ? 'solid' : 'shortdash',
        zIndex: ghost ? 0 : 1,
      })
      line.setMap(map)
      overlaysRef.current.push(line)
      // 연결 구간의 출발점(전날 마지막 장소)이 그날 범위에서 너무 멀지 않으면 범위에 포함해 흐름이 보이게
      if (!ghost && path.length) {
        const farKm = Math.max(...path.map((p: any) => approximateDistanceKm({ lat: p.getLat(), lng: p.getLng() }, link.from)))
        if (farKm <= CONNECTOR_FIT_KM) bounds.extend(new maps.LatLng(link.from.lat, link.from.lng))
      }
    }

    if (route && path.length > 1) {
      // 구간마다 실도로 경로가 있으면 그 선을, 없으면 두 장소를 잇는 직선을 그린다
      for (let i = 1; i < path.length; i++) {
        const road = paths?.[i]
        const segment =
          road && road.length > 1 ? road.map(([lat, lng]) => new maps.LatLng(lat, lng)) : [path[i - 1], path[i]]
        segment.forEach((p: any) => bounds.extend(p))
        const line = new maps.Polyline({
          path: segment,
          strokeWeight: road && road.length > 1 ? 5 : 3,
          strokeColor: active[i]?.color ?? active[0]?.color ?? DEFAULT_COLOR,
          strokeOpacity: 0.9,
          strokeStyle: road && road.length > 1 ? 'solid' : 'shortdash',
        })
        line.setMap(map)
        overlaysRef.current.push(line)
      }
    }

    const single = path.length === 1 && !(links ?? []).some((l) => l.style === 'connector')
    boundsRef.current = single ? null : bounds
    map.relayout()

    // 장소 구성(어떤 장소들인지)이 바뀌었을 때만 범위를 다시 맞춘다.
    // 순서 변경·선택 강조·라벨 토글처럼 구성이 같은 변화에서는 사용자가 확대한 상태를 그대로 둔다.
    const fitKey = [
      ...markers.filter((m) => !m.muted).map((m) => m.place.id).sort(),
      '|', ...(links ?? []).filter((l) => l.style === 'connector').map((l) => `${l.from.id}>${l.to.id}`),
    ].join(',')
    if (fitKey !== fitKeyRef.current) {
      fitKeyRef.current = fitKey
      if (single) {
        map.setCenter(path[0])
        map.setLevel(5)
      } else {
        map.setBounds(bounds, 48, 48, 48, 48)
      }
    }
    applyLabelVisibility(map.getLevel())
  }, [markers, route, paths, links, showLabels, onSelect, failed, ready])

  // 많이 축소하면 이름 라벨이 겹치므로 숨기고, 확대하면 보여준다
  const applyLabelVisibility = (level: number) => {
    const show = level <= LABEL_MAX_LEVEL
    labelsRef.current.forEach((el) => {
      el.style.display = show ? '' : 'none'
    })
  }
  useEffect(() => {
    const maps = window.kakao?.maps
    const map = mapRef.current
    if (failed || !ready || !maps || !map) return
    const handler = () => applyLabelVisibility(map.getLevel())
    maps.event.addListener(map, 'zoom_changed', handler)
    return () => maps.event.removeListener(map, 'zoom_changed', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, failed])

  // 바텀시트처럼 화면 밖에서 만들어졌다가 나타나는 경우 — 애니메이션이 끝난 뒤 다시 배치
  useEffect(() => {
    const el = containerRef.current
    if (failed || !el || typeof IntersectionObserver === 'undefined') return
    const refit = () => {
      const map = mapRef.current
      if (!map) return
      map.relayout()
      if (boundsRef.current) map.setBounds(boundsRef.current, 48, 48, 48, 48)
    }
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        refit()
        window.setTimeout(refit, 450) // 슬라이드 애니메이션 종료 후 한 번 더
      }
    })
    io.observe(el)
    return () => io.disconnect()
  }, [failed, ready])

  // 바텀시트 안에서 크기가 나중에 잡히는 경우 대비
  useEffect(() => {
    const el = containerRef.current
    if (failed || !el || typeof ResizeObserver === 'undefined') return
    // 바텀시트가 열리며 크기가 0 → 실제 크기로 바뀔 때, 다시 레이아웃하고 범위도 다시 맞춘다
    const ro = new ResizeObserver(() => {
      const map = mapRef.current
      if (!map) return
      map.relayout()
      if (boundsRef.current) map.setBounds(boundsRef.current, 48, 48, 48, 48)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [failed])

  if (failed) return <MockMap {...props} />

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className={cn('w-full overflow-hidden rounded-2xl bg-ink-100')}
      aria-label="카카오 지도"
    />
  )
}
