import Icon from '@/components/icon'

/**
 * 목록을 한참 훑고 내려온 사람을 메인 기능으로 되돌리는 띠.
 * 홈 아래쪽은 축제·권역·추천이라 스크롤할수록 '카탈로그 앱'처럼 읽힙니다.
 * 끝에서 한 번 더 링크 이야기를 꺼내 주가 무엇인지 다시 세웁니다.
 */
export default function LinkCta({ onFocusInput }: { onFocusInput: () => void }) {
  return (
    <section className="px-5 py-7">
      <button
        type="button"
        onClick={onFocusInput}
        className="pressable flex w-full items-center gap-3.5 rounded-2xl bg-brand-500 p-4 text-left text-white"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15">
          <Icon name="link" size={20} strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-extrabold">봐 둔 영상이 있나요?</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-white/75">
            링크만 붙여넣으면 그 안의 장소를 찾아 일정까지 만들어 드려요
          </p>
        </div>
        <Icon name="chevron-right" size={20} className="shrink-0 text-white/70" />
      </button>
    </section>
  )
}
