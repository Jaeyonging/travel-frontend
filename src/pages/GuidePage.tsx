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
  body: string
  /** 화면 안에서 실제로 보게 될 문구를 그대로 보여줍니다 */
  sample?: { label: string; lines: string[] }
}

const STEPS: Step[] = [
  {
    icon: 'link',
    title: '마음에 든 영상의 링크를 복사해요',
    body: '유튜브에서 여행 영상을 보다가 공유 → 링크 복사를 누르세요. 블로그 글 주소도 됩니다. (인스타그램은 아직 읽을 수 없어요)',
  },
  {
    icon: 'sparkle',
    title: '홈에서 붙여넣고 누르면 끝',
    body: '홈 맨 위 입력칸에 붙여넣기를 누르면 복사한 주소가 들어갑니다. 영상 제목이 같이 복사돼도 알아서 주소만 골라내요.',
    sample: {
      label: '홈에서 이렇게 보여요',
      lines: ['유튜브, 블로그 링크 붙여넣기   [붙여넣기]', '[ 영상 속 여행지 찾기 ]'],
    },
  },
  {
    icon: 'shield',
    title: '찾아낸 장소를 확인해요',
    body: '영상 제목·설명은 물론 자동 생성 자막까지 읽어 장소 이름을 뽑고, 한국관광공사 공공데이터와 대조합니다.',
    sample: {
      label: '장소마다 붙는 표시',
      lines: [
        '확정 — 공공데이터에서 같은 곳을 찾았어요',
        '유력 — 비슷한 이름이 있어요. 한 번 확인해 주세요',
        '확인필요 — 못 찾았어요. SNS 별칭일 수 있어요',
      ],
    },
  },
  {
    icon: 'bookmark',
    title: '갈 곳만 골라 담아요',
    body: '마음에 드는 곳만 담은 곳에 넣으세요. 링크가 없어도 탐색 탭에서 강원도 3,000여 곳을 직접 담을 수 있어요.',
  },
  {
    icon: 'route',
    title: '날짜만 고르면 동선이 나와요',
    body: '언제 가는지, 자차인지 대중교통인지, 누구와 가는지만 고르면 됩니다. 이동 시간은 카카오 실제 도로 길찾기 기준이에요.',
  },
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

      <ol className="space-y-3 px-5 pt-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="surface overflow-hidden">
            <div className="card-head">
              <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-brand-500 text-[12.5px] font-extrabold tabular-nums text-white">
                {i + 1}
              </span>
              <h2 className="min-w-0 flex-1 text-[14.5px] font-extrabold tracking-tight text-ink-900">
                {step.title}
              </h2>
              <Icon name={step.icon} size={16} className="shrink-0 text-ink-300" />
            </div>
            <div className="p-4">
              <p className="text-[13px] leading-relaxed text-ink-700">{step.body}</p>
              {step.sample && (
                <div className="mt-3 rounded-xl bg-parchment p-3 ring-1 ring-inset ring-ink-100">
                  <p className="text-[11px] font-bold text-ink-500">{step.sample.label}</p>
                  <ul className="mt-1.5 space-y-1">
                    {step.sample.lines.map((line) => (
                      <li key={line} className="text-[12.5px] leading-snug text-ink-700">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {/*
       * 유튜브 공유 시트에서 바로 넘겨받는 기능은 아직 안 들어갔습니다(.claude/youtube-share.md).
       * 되는 것처럼 적어 두면 사용자가 시도했다가 실패합니다. 준비 중이라고 밝혀 둡니다.
       */}
      <section className="px-5 pt-6">
        <div className="rounded-2xl bg-ink-50 p-4 ring-1 ring-inset ring-ink-200">
          <p className="inline-block rounded-md bg-ink-200 px-1.5 py-[2px] text-[11px] font-extrabold text-ink-700">
            준비 중
          </p>
          <p className="mt-2 text-[14px] font-extrabold tracking-tight text-ink-900">
            유튜브에서 곧바로 넘기기
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
            유튜브·블로그를 보다가 <span className="font-bold text-ink-700">공유하기 → 강원 플랜잇</span>을 고르면
            앱이 열리면서 바로 장소를 찾아 드리는 기능을 준비하고 있어요. 그때까지는 링크를 복사해서 붙여넣어
            주세요.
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
