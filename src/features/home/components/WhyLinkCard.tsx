import Icon, { type IconName } from '@/components/icon'
import { Button } from '@/components/ui'

/**
 * 링크로 시작하면 뭐가 나은지 — 이 앱의 핵심 주장.
 *
 * 예전엔 '이렇게 써요'라고 동작 순서만 적어 뒀는데, 순서는 위 입력 카드에서 이미 보여줍니다.
 * 처음 온 사람에게 필요한 건 순서가 아니라 '손으로 하는 것보다 왜 나은가'입니다.
 * 아래 세 가지는 전부 실제로 도는 동작이라 과장이 아닙니다
 * (lib/sns.js 자막 수집, lib/extractor.js 공공데이터 대조, lib/directions.js 실도로 길찾기).
 */
const MERITS: { icon: IconName; title: string; desc: string }[] = [
  {
    icon: 'play',
    title: '자막까지 읽어요',
    desc: '제목·설명에 안 적히고 말로만 지나간 가게 이름도 잡아냅니다.',
  },
  {
    icon: 'shield',
    title: '공공데이터로 확인해요',
    desc: '한국관광공사 자료에서 같은 장소를 찾은 곳만 확정으로 표시합니다.',
  },
  {
    icon: 'car',
    title: '실제 도로로 계산해요',
    desc: '직선거리 어림이 아니라 카카오 길찾기 기준 이동 시간으로 동선을 짭니다.',
  },
]

export interface WhyLinkCardProps {
  onExplore: () => void
}

export default function WhyLinkCard({ onExplore }: WhyLinkCardProps) {
  return (
    <section className="px-5 py-5">
      <div className="surface overflow-hidden">
        <div className="bg-brand-500 px-5 py-4 text-white">
          <p className="text-[11.5px] font-bold tracking-[0.08em] text-brand-200">왜 링크로 시작하나요</p>
          <h2 className="mt-1 text-[19px] font-extrabold leading-snug tracking-tight text-white">
            영상 보면서 받아적고
            <br />
            지도에 하나씩 검색하지 않아도 돼요
          </h2>
        </div>

        <ul className="divide-y divide-ink-100">
          {MERITS.map((m) => (
            <li key={m.title} className="flex gap-3 px-5 py-3.5">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-500">
                <Icon name={m.icon} size={16} strokeWidth={2.1} />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-extrabold tracking-tight">{m.title}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">{m.desc}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* 예시 실행은 위 결과 카드가 증거와 함께 맡습니다. 여기까지 버튼을 두면 같은 일이 세 번입니다 */}
        <div className="px-5 pb-4 pt-3.5">
          <Button size="md" variant="outline" full onClick={onExplore}>
            링크 없이 둘러보기
          </Button>
        </div>
      </div>
    </section>
  )
}
