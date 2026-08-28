/** 목록을 이어서 불러올 때 PlaceRow와 같은 모양으로 자리를 잡아두는 스켈레톤 */
export default function PlaceRowSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-ink-100/70" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-3.5 px-4 py-3.5">
          <span className="shimmer block h-[82px] w-[82px] shrink-0 rounded-2xl" />
          <span className="min-w-0 flex-1">
            <span className="shimmer block h-4 w-3/5 rounded-md" />
            <span className="shimmer mt-2.5 block h-3 w-2/5 rounded-md" />
            <span className="shimmer mt-2.5 block h-3 w-1/4 rounded-md" />
          </span>
          <span className="shimmer h-9 w-9 shrink-0 rounded-full" />
        </li>
      ))}
    </ul>
  )
}
