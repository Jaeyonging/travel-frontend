/**
 * 페이지 끝을 마무리하는 강원 능선 띠.
 * 내용이 적은 화면에서 아래쪽 여백이 휑해 보이지 않게 하고, 여행지 분위기를 남깁니다.
 */
export default function Ridge({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <svg viewBox="0 0 390 110" className="h-auto w-full" preserveAspectRatio="none">
        {/* 먼 능선 */}
        <path d="M0 74 L58 40 L104 66 L150 30 L206 68 L258 44 L312 72 L360 50 L390 68 L390 110 L0 110 Z" fill="#d4e2d8" opacity=".75" />
        {/* 앞 능선 */}
        <path d="M0 92 L46 66 L92 88 L142 58 L196 90 L246 70 L300 92 L348 74 L390 90 L390 110 L0 110 Z" fill="#b0cbb9" opacity=".8" />
        {/* 능선을 따라 흐르는 여정선 */}
        <path
          d="M10 100 C 70 88, 118 104, 176 94 S 300 84, 380 96"
          fill="none"
          stroke="#1b4d3c"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="4 8"
          opacity=".35"
        />
        <circle cx="10" cy="100" r="3" fill="#1b4d3c" opacity=".45" />
        <circle cx="380" cy="96" r="3" fill="#c9852b" opacity=".8" />
      </svg>
    </div>
  )
}
