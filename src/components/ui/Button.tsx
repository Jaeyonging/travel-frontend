import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'dark' | 'soft' | 'outline' | 'ghost' | 'kakao'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-500 text-white shadow-[0_8px_18px_-10px_rgba(27,77,60,.6)] hover:bg-brand-600 active:bg-brand-700 active:shadow-none disabled:bg-ink-100 disabled:text-ink-300 disabled:shadow-none',
  dark: 'bg-ink-900 text-white active:bg-ink-800 disabled:bg-ink-100',
  soft: 'bg-brand-50 text-brand-600 active:bg-brand-100',
  outline: 'bg-white text-ink-800 ring-1 ring-inset ring-ink-200 hover:bg-ink-50 active:bg-ink-100',
  ghost: 'text-ink-500 hover:bg-ink-50 active:bg-ink-100',
  kakao: 'bg-[#FEE500] text-[#191600] active:brightness-95',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12.5px] rounded-[10px]',
  md: 'h-11 px-4 text-[14px] rounded-[12px]',
  lg: 'h-[54px] px-5 text-[16px] rounded-[14px]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  full?: boolean
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  full = false,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'pressable inline-flex items-center justify-center gap-1.5 font-bold transition-colors duration-200 disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
