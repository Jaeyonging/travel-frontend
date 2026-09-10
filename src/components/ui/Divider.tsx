/**
 * 섹션 구분선.
 *
 * label 을 주면 선 가운데에 글자가 앉습니다.
 * 구간이 바뀌는 이유를 밝혀야 할 때 쓰는데, 설명 문장을 페이지에 그냥 떨어뜨리면
 * 앞 카드의 꼬리말인지 뒤 섹션의 머리말인지 안 읽힙니다. 선 위에 앉히면 경계로 읽힙니다.
 */
export default function Divider({ label }: { label?: string } = {}) {
  if (!label) return <div aria-hidden className="dashed-rule mx-5 h-px" />
  return (
    <div className="mx-5 flex items-center gap-3">
      <span aria-hidden className="h-px flex-1 bg-ink-200" />
      <span className="shrink-0 text-[12px] font-bold text-ink-500">{label}</span>
      <span aria-hidden className="h-px flex-1 bg-ink-200" />
    </div>
  )
}
