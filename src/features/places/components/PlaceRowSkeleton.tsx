/** 목록을 이어서 불러올 때 PlaceRow와 같은 모양으로 자리를 잡아두는 스켈레톤 */
export default function PlaceRowSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-ink-100" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-5 py-3">
          <span className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-xl bg-ink-50" />
          <span className="min-w-0 flex-1">
            <span className="block h-4 w-3/5 animate-pulse rounded-md bg-ink-50" />
            <span className="mt-2 block h-3 w-2/5 animate-pulse rounded-md bg-ink-50" />
            <span className="mt-2 block h-3 w-1/4 animate-pulse rounded-md bg-ink-50" />
          </span>
          <span className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-ink-50" />
        </li>
      ))}
    </ul>
  )
}
