import { useEffect, useRef, useState } from 'react'
import Icon, { type IconName } from '@/components/icon'
import Photo from '@/components/photo'
import { Button } from '@/components/ui'
import { sceneOfPlace } from '@/lib/scene'
import { splitLinkInput } from '@/lib/url'
import type { Place } from '@/types'

/** 아래쪽 배너가 이 입력창으로 되돌아올 때 쓰는 id */
export const LINK_INPUT_ID = 'home-link-input'

const STEPS: { icon: IconName; label: string }[] = [
  { icon: 'link', label: '링크 붙여넣기' },
  { icon: 'sparkle', label: '장소 찾기' },
  { icon: 'route', label: '일정 완성' },
]

export interface LinkInputCardProps {
  /** 배경 사진으로 쓸 대표 명소 (없으면 일러스트) */
  cover?: Place
  /** note: 영상 속 장소 이름 등 선택 메모 */
  onAnalyze: (url: string, note?: string) => void
  onPasteFallback: () => string
  onToast: (message: string) => void
  /** 공유 진입에서 "나중에"를 고른 경우 등, 밖에서 입력창을 채워 줄 때 */
  initialUrl?: string
}

/**
 * 홈 최상단 — 링크 작업대.
 *
 * 예전엔 288px 짜리 사진 띠가 위에 따로 있고 그 아래 작은 입력 카드가 걸쳐 있었습니다.
 * 아무 일도 하지 않는 사진이 정작 이 앱의 본 기능보다 넓은 자리를 차지했습니다.
 * 지금은 사진을 배경으로 뒤에 깔고, 흰 작업대가 첫 화면의 주인공이 됩니다.
 */
export default function LinkInputCard({
  cover,
  onAnalyze,
  onPasteFallback,
  onToast,
  initialUrl,
}: LinkInputCardProps) {
  const [url, setUrl] = useState(initialUrl ? splitLinkInput(initialUrl).url : '')
  // 선택 메모 — 설명란·자막에 장소 이름이 없는 영상이면 사용자가 알려준 이름으로 찾는다
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // 붙여넣은 글에서 링크만 입력창에, 지도 공유 글의 장소명·주소는 메모로 (메모를 이미 적었으면 건드리지 않음)
  const applyInput = (text: string) => {
    const { url: link, note: fromShare } = splitLinkInput(text)
    setUrl(link)
    if (fromShare && !note.trim()) {
      setNote(fromShare)
      setNoteOpen(true)
    }
    return Boolean(fromShare)
  }
  useEffect(() => {
    if (initialUrl) applyInput(initialUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl])

  /*
   * 클립보드는 사용자가 '붙여넣기'를 누를 때만 읽습니다.
   * 홈에 들어오자마자 몰래 읽어 "복사해 오신 링크가 있어요" 를 띄워 봤는데,
   * 앱이 클립보드를 들여다보는 게 기분 나쁘고 권한 상태에 따라 홈 모양도 들쭉날쭉했습니다.
   *
   * 읽기가 되는 곳도 생각보다 적습니다. 안드로이드 WebView에는 권한 자체가 없고
   * 사파리는 제스처가 있어도 거부할 수 있습니다. 그럴 땐 조용히 실패하지 말고
   * 입력창을 열어 줘서 길게 눌러 붙여넣게 안내합니다.
   */
  const handlePaste = async () => {
    try {
      // 유튜브 '공유 > 복사'는 "영상 제목 https://youtu.be/…" 문장이라 URL만 뽑아 씁니다
      const text = await navigator.clipboard?.readText()
      if (text && /https?:\/\//.test(text)) {
        if (applyInput(text)) onToast('지도 공유 글의 장소 이름을 메모에 넣었어요')
        return
      }
    } catch {
      /* 권한 없음 또는 지원하지 않는 환경 */
    }
    const fallback = onPasteFallback()
    if (fallback) {
      setUrl(fallback)
      onToast('예시 링크를 넣었어요')
      return
    }
    inputRef.current?.focus()
    inputRef.current?.select()
    onToast('입력창을 길게 눌러 붙여넣어 주세요')
  }

  return (
    <section className="relative overflow-hidden">
      {/* 사진은 배경으로만 깔립니다. 위에 스크림을 두껍게 얹어 작업대가 확실히 앞에 서게 합니다 */}
      <div aria-hidden className="absolute inset-0">
        {cover ? (
          <Photo
            seed={cover.id} src={cover.image} width={800} alt="" kind={sceneOfPlace(cover)}
            className="h-full w-full [&_img]:animate-ken-burns [&_svg]:animate-ken-burns"
          />
        ) : (
          <Photo seed="hero" kind="mountain" mood="day" className="h-full w-full [&_svg]:animate-ken-burns" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink-900/75 via-ink-900/70 to-ink-900/85" />
      </div>

      <div className="relative px-5 pb-6 pt-6">
        <h1 className="text-[27px] font-extrabold leading-[1.2] tracking-[-0.022em] text-white min-[380px]:text-[29px]">
          영상 속 강원도를
          <br />
          일정으로.
        </h1>

        {/* 쓰는 법은 문장 대신 세 칸으로 — 첫 화면에서 설명 문단을 읽지 않아도 흐름이 보이게 */}
        <ol className="mt-4 flex items-center gap-1.5 text-[12px] font-bold text-white/90">
          {STEPS.map((step, i) => (
            <li key={step.label} className="flex items-center gap-1.5">
              {i > 0 && <Icon name="chevron-right" size={12} strokeWidth={2.6} className="text-white/45" />}
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 py-1 pl-1 pr-2.5 ring-1 ring-inset ring-white/20 backdrop-blur">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-brand-600">
                  <Icon name={step.icon} size={11} strokeWidth={2.6} />
                </span>
                {step.label}
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-4 rounded-2xl bg-white p-3.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)]">
            <div className="flex items-center gap-2 rounded-xl px-3 ring-1 ring-inset ring-ink-200 transition focus-within:ring-[1.5px] focus-within:ring-brand-400">
              <Icon name="link" size={18} className="shrink-0 text-ink-300" />
              <input
                id={LINK_INPUT_ID}
                ref={inputRef}
                value={url}
                onChange={(e) => {
                  const v = e.target.value
                  // 길게 눌러 붙여넣은 공유 글(공백 + 링크)은 바로 나눠 둔다. 직접 타이핑하는 중에는 그대로
                  if (/\s/.test(v.trim()) && /https?:\/\//.test(v)) {
                    if (applyInput(v)) onToast('지도 공유 글의 장소 이름을 메모에 넣었어요')
                  } else setUrl(v)
                }}
                onKeyDown={(e) => e.key === 'Enter' && onAnalyze(url, note)}
                placeholder="유튜브, 블로그 링크 붙여넣기"
                aria-label="분석할 링크"
                className="h-[52px] w-full bg-transparent text-[16px] text-ink-900 outline-none placeholder:text-[14.5px] placeholder:text-ink-300"
              />
              {url ? (
                <button
                  type="button"
                  onClick={() => setUrl('')}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-50 text-ink-500"
                  aria-label="지우기"
                >
                  <Icon name="close" size={14} strokeWidth={2.4} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePaste}
                  className="pressable shrink-0 rounded-lg bg-brand-50 px-3 py-2 text-[13px] font-extrabold text-brand-600 active:bg-brand-100"
                >
                  붙여넣기
                </button>
              )}
            </div>

            {noteOpen ? (
              <div className="mt-2 flex items-center gap-2 rounded-xl px-3 ring-1 ring-inset ring-ink-200 transition focus-within:ring-[1.5px] focus-within:ring-brand-400">
                <Icon name="bookmark" size={16} className="shrink-0 text-ink-300" />
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onAnalyze(url, note)}
                  maxLength={300}
                  placeholder="예: 속초 칠성조선소, 영금정"
                  aria-label="영상 속 장소 이름 메모"
                  className="h-11 w-full bg-transparent text-[16px] text-ink-900 outline-none placeholder:text-[13.5px] placeholder:text-ink-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    setNote('')
                    setNoteOpen(false)
                  }}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-50 text-ink-500"
                  aria-label="메모 지우기"
                >
                  <Icon name="close" size={13} strokeWidth={2.4} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNoteOpen(true)}
                className="pressable mt-2 flex items-center gap-1 px-0.5 text-[12px] font-semibold text-ink-500"
              >
                <Icon name="plus" size={12} strokeWidth={2.4} />
                장소 이름 메모 (선택)
              </button>
            )}

            <Button size="lg" full className="mt-2" onClick={() => onAnalyze(url, note)}>
              <Icon name="sparkle" size={18} strokeWidth={2.2} />
              영상 속 여행지 찾기
            </Button>

        </div>

      </div>
    </section>
  )
}

