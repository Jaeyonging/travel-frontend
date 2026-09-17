import Icon from '@/components/icon'
import { Button } from '@/components/ui'
import Sheet from '@/components/ui/Sheet'

export interface SharedLinkSheetProps {
  /** 공유받은 링크. null이면 시트를 닫는다 */
  url: string | null
  isLoggedIn: boolean
  onClose: () => void
  /** 바로 분석 시작 */
  onAnalyze: (url: string) => void
  /** 로그인하러 가기 (링크는 보관해 뒀다가 로그인 뒤 이어간다) */
  onLogin: (url: string) => void
}

/** 링크에서 도메인만 짧게 — 유튜브 주소는 길고 사용자에게 의미도 없다 */
function shortHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * 다른 앱에서 링크를 공유해 들어왔을 때 홈 위에 뜨는 시트 (lib/sharedLink.ts).
 * 로그인 전이면 로그인부터 권하고, 로그인 뒤에는 바로 분석할지 묻는다.
 * 분석 자체는 로그인 없이도 되므로 "로그인 없이 바로 찾기"도 열어 둔다.
 */
export default function SharedLinkSheet({ url, isLoggedIn, onClose, onAnalyze, onLogin }: SharedLinkSheetProps) {
  const open = Boolean(url)
  return (
    <Sheet open={open} onClose={onClose} title="공유한 링크로 일정 만들기">
      {url && (
        <div className="px-5">
          <div className="flex items-center gap-2.5 rounded-xl bg-ink-50 px-3.5 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand-500 shadow-sm">
              <Icon name="link" size={18} strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-ink-500">{shortHost(url)}</p>
              <p className="truncate text-[13.5px] font-semibold text-ink-900">{url}</p>
            </div>
          </div>

          {isLoggedIn ? (
            <>
              <p className="mt-4 text-[15px] font-extrabold leading-snug text-ink-900">
                이 링크로 영상 속 여행지를 바로 찾을까요?
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                영상·글에 나온 장소를 뽑아 담아 두면, 실제 이동 시간으로 일정을 만들 수 있어요.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button size="lg" full onClick={() => onAnalyze(url)}>
                  <Icon name="sparkle" size={18} strokeWidth={2.2} />
                  바로 찾기
                </Button>
                <Button size="lg" full variant="outline" onClick={onClose}>
                  나중에 · 입력창에만 넣어 두기
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-4 text-[15px] font-extrabold leading-snug text-ink-900">
                로그인하고 이 링크로 일정을 만들까요?
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
                로그인하면 찾은 장소와 일정이 계정에 저장돼 다른 기기에서도 이어서 볼 수 있어요.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button size="lg" full onClick={() => onLogin(url)}>
                  로그인하고 계속
                </Button>
                <Button size="lg" full variant="outline" onClick={() => onAnalyze(url)}>
                  로그인 없이 바로 찾기
                </Button>
                <Button size="md" full variant="ghost" onClick={onClose}>
                  나중에
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}
