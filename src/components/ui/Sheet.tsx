import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { useBackToClose } from '@/hooks/useBackToClose'

const EXIT_MS = 260
/** 이만큼 아래로 끌면 닫습니다 */
const CLOSE_THRESHOLD = 90

export interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}

/** 하단에서 올라오는 바텀시트 — 손잡이를 누르거나 아래로 끌어서 닫을 수 있습니다 */
export default function Sheet({ open, onClose, title, children }: SheetProps) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  /* 한 번이라도 손으로 끌면 CSS 키프레임 대신 인라인 transform으로 움직입니다.
     키프레임은 fill-mode가 both라 인라인 값을 덮어써서 손가락을 따라가지 못합니다. */
  const [manual, setManual] = useState(false)
  const startY = useRef(0)
  /* 끌었다 놓으면 pointerup 뒤에 click까지 따라옵니다.
     이걸 걸러내지 않으면 임계값보다 조금 끌었다 놓아도 시트가 닫혀 버립니다. */
  const moved = useRef(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
      setDragY(0)
      setDragging(false)
      setManual(false)
      return
    }
    if (!mounted) return
    setClosing(true)
    const timer = window.setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, EXIT_MS)
    return () => clearTimeout(timer)
  }, [open, mounted])

  // 뒤로가기를 누르면 이전 화면으로 가지 않고 시트만 닫힌다
  useBackToClose(open, onClose)

  // 시트가 열려 있는 동안 배경 스크롤 잠금
  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  useEffect(() => {
    if (!mounted) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mounted, onClose])

  const handleDown = (e: ReactPointerEvent<HTMLElement>) => {
    startY.current = e.clientY
    moved.current = false
    setDragging(true)
    setManual(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragging) return
    const dy = e.clientY - startY.current
    if (Math.abs(dy) > 6) moved.current = true
    // 위로 끌면 거의 따라오지 않게 저항을 줍니다
    setDragY(dy > 0 ? dy : dy * 0.2)
  }

  const handleUp = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragging) return
    setDragging(false)
    const dy = e.clientY - startY.current
    if (dy > CLOSE_THRESHOLD) {
      setDragY(window.innerHeight)
      onClose()
    } else {
      setDragY(0)
    }
  }

  // 손잡이를 그냥 누르면 닫고, 끌었다 놓은 경우는 무시합니다
  const handleClick = () => {
    if (moved.current) {
      moved.current = false
      return
    }
    onClose()
  }

  if (!mounted) return null

  const offset = Math.max(dragY, 0)

  return (
    <div className="fixed inset-0 z-50 flex justify-center tablet:pl-[var(--rail-w)]" role="dialog" aria-modal="true">
      <div
        className={cn(
          'absolute inset-0 bg-ink-900/45',
          !manual && (closing ? 'animate-backdrop-out' : 'animate-backdrop-in'),
        )}
        style={manual ? { opacity: Math.max(0, 1 - offset / 320) } : undefined}
        onClick={onClose}
      />
      <div
        className={cn(
          'gpu relative mt-auto w-full max-w-[480px] rounded-t-3xl bg-white shadow-sheet',
          // 태블릿: 바닥에 붙은 시트 대신 화면 가운데 뜨는 창
          'tablet:my-auto tablet:max-w-[560px] tablet:overflow-hidden tablet:rounded-3xl',
          !manual && (closing ? 'animate-sheet-down' : 'animate-sheet-up'),
        )}
        style={
          manual
            ? {
                transform: `translateY(${offset}px)`,
                transition: dragging ? 'none' : 'transform .26s cubic-bezier(.22,1,.36,1)',
              }
            : undefined
        }
      >
        {/* 손잡이 — 누르면 바로 닫히고, 아래로 끌면 손가락을 따라 내려갑니다 */}
        <button
          type="button"
          aria-label="닫기"
          onClick={handleClick}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="group flex w-full cursor-grab touch-none justify-center px-5 pb-2 pt-3.5 active:cursor-grabbing"
        >
          <span className="h-1 w-9 rounded-full bg-ink-200 transition-colors duration-200 group-active:bg-ink-300" />
        </button>
        {title && (
          <div className="flex items-center justify-between px-5 pb-2">
            <h3 className="text-[18px] font-extrabold tracking-[-0.03em]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-full text-ink-500 active:bg-ink-50"
              aria-label="닫기"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
        {/* 아래 여백은 padding 대신 빈 칸으로 둔다 — padding이면 안쪽의 sticky 하단 버튼이 그만큼 위에 떠서
            버튼 아래로 본문이 비쳐 보였다(장소·축제 상세 시트) */}
        <div className="max-h-[76vh] overflow-y-auto overscroll-contain">
          {children}
          <div aria-hidden className="h-8" />
        </div>
      </div>
    </div>
  )
}
