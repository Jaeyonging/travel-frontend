import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon, { type IconName } from '@/components/icon'
import { TopBar } from '@/components/layout'
import { Button } from '@/components/ui'
import { markGuideSeen } from '@/lib/guide'
import { ROUTES } from '@/app/routes'

interface Step {
  icon: IconName
  title: string
  /** 한 줄 보충 — 제목만으로 모자란 것만 */
  note?: string
}

const STEPS: Step[] = [
  { icon: 'link', title: '영상 링크를 복사해요', note: '유튜브·블로그 (인스타그램은 아직 안 돼요)' },
  { icon: 'search', title: '홈에 붙여넣어요' },
  { icon: 'shield', title: '찾아낸 장소를 확인해요', note: '한국관광공사 데이터와 맞춰 봐요' },
  { icon: 'bookmark', title: '갈 곳만 담아요', note: '링크 없이 탐색에서 담아도 돼요' },
  { icon: 'route', title: '날짜를 고르면 동선이 나와요' },
]

/** 처음 온 사람에게 쓰는 법을 한 번에 알려주는 화면 */
export default function GuidePage() {
  const navigate = useNavigate()

  // 이 화면을 봤다는 것만 기록합니다. 끝까지 읽지 않고 나가도 다시 붙잡지 않습니다
  useEffect(() => {
    markGuideSeen()
  }, [])

  return (
    <div className="pb-8">
      <TopBar title="사용법" back />

      <section className="px-5 pb-2 pt-5">
        <p className="text-[12px] font-bold tracking-[0.08em] text-brand-500">1분이면 충분해요</p>
        <h1 className="mt-1.5 text-[24px] font-extrabold leading-snug tracking-tight">
          링크 하나로
          <br />
          여행 일정까지 만들어요
        </h1>
      </section>

      <ol className="surface mx-5 mt-3 divide-y divide-ink-100">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex items-center gap-3 px-4 py-3.5">
            <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-brand-500 text-[12.5px] font-extrabold tabular-nums text-white">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[14.5px] font-extrabold tracking-tight text-ink-900">{step.title}</h2>
              {step.note && <p className="mt-0.5 text-[12.5px] text-ink-500">{step.note}</p>}
            </div>
            <Icon name={step.icon} size={18} className="shrink-0 text-brand-600" />
          </li>
        ))}
      </ol>

      {/*
       * 유튜브 공유 시트에서 바로 넘겨받는 기능은 아직 안 들어갔습니다(.claude/youtube-share.md).
       * 되는 것처럼 적어 두면 사용자가 시도했다가 실패합니다. 준비 중이라고 밝혀 둡니다.
       */}
      <section className="px-5 pt-6">
        <div className="surface p-4">
          <p className="inline-block rounded-md bg-ink-200 px-1.5 py-[2px] text-[11px] font-extrabold text-ink-700">
            준비 중
          </p>
          <p className="mt-2 text-[14px] font-extrabold tracking-tight text-ink-900">
            유튜브에서 곧바로 넘기기
          </p>
          <p className="mt-1 text-[12.5px] text-ink-500">
            공유하기 → 강원 플랜잇으로 바로 열기
          </p>
        </div>
      </section>

      <section className="px-5 pt-7">
        <Button size="lg" full onClick={() => navigate(ROUTES.home, { replace: true })}>
          링크 넣으러 가기
        </Button>
        <button
          type="button"
          onClick={() => navigate(ROUTES.explore, { replace: true })}
          className="pressable mt-2 w-full rounded-lg py-2.5 text-[13px] font-bold text-ink-500 active:bg-ink-50"
        >
          링크 없이 먼저 둘러볼래요
        </button>
      </section>
    </div>
  )
}
