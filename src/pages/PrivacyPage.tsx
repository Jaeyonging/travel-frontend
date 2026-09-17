import { TopBar } from '@/components/layout'
import { CardSection, type CardAccent } from '@/components/ui'
import type { IconName } from '@/components/icon'

const SECTIONS: { title: string; icon: IconName; accent: CardAccent; body: string[] }[] = [
  {
    title: '수집하는 정보',
    icon: 'user',
    accent: 'forest',
    body: [
      '카카오 로그인 시 카카오가 제공하는 닉네임과 프로필 이미지만 받습니다. 이메일, 전화번호, 생년월일은 요청하지 않습니다.',
      'Apple로 로그인 시 Apple이 발급하는 사용자 식별자와, 처음 로그인할 때 동의한 경우 이름만 받습니다. 이메일은 요청하지 않습니다.',
      'Google로 로그인 시 Google이 제공하는 사용자 식별자, 이름, 프로필 사진, 이메일 주소를 받습니다. 이메일은 계정을 구분하는 데만 쓰고 광고나 마케팅에 쓰지 않습니다.',
      '게스트로 시작하면 임의의 게스트 ID만 만들어지며 24시간 뒤 자동으로 지워집니다.',
      '담은 곳, 분석한 SNS 링크, 만든 일정은 로그인한 계정에 연결해 저장합니다. 로그인하지 않으면 이 기기 브라우저에만 남습니다.',
      '하루 링크 분석 횟수(게스트 3번, 회원 5번)를 세기 위해 새 링크 분석을 시작한 날짜와 요청 IP 주소를 기록합니다. 어떤 링크였는지는 기록하지 않고, IP 주소는 이틀 뒤 지웁니다.',
    ],
  },
  {
    title: '저장하지 않는 것',
    icon: 'shield',
    accent: 'sea',
    body: [
      'SNS 영상 원본, 댓글, 시청 기록은 저장하지 않습니다. 영상의 제목, 설명, 썸네일 주소와 거기서 찾은 장소 이름만 보관합니다.',
      '위치 정보는 지도 표시와 길찾기에만 쓰이고 서버에 기록하지 않습니다.',
      'iOS 앱의 여행 전날 알림은 기기 안에서만 예약되며, 알림 내용이나 허용 여부는 서버로 보내지 않습니다.',
    ],
  },
  {
    title: '이용 목적',
    icon: 'route',
    accent: 'amber',
    body: [
      '여행 일정 생성과 담은 곳 동기화, 카카오톡 공유 링크 생성에만 사용합니다.',
      '광고나 제3자 마케팅에 제공하지 않습니다.',
    ],
  },
  {
    title: '보관 기간과 삭제',
    icon: 'trash',
    accent: 'coral',
    body: [
      'MY 탭의 회원 탈퇴를 누르면 계정과 계정에 연결된 데이터(담은 곳, 알림, 저장 목록)가 즉시 삭제됩니다. Apple로 로그인한 계정은 탈퇴 시 Apple 연동도 함께 해제합니다.',
      '앱에서 탈퇴하기 어려우면 아래 연락처로 로그인 방식과 닉네임을 알려주세요. 확인 후 바로 삭제합니다.',
      '분석한 SNS 링크의 장소 매칭 결과는 다른 사용자가 같은 링크를 붙여넣을 때 재사용하기 위해 링크 단위로만 보관합니다. 누가 분석했는지는 남기지 않습니다.',
      '분석된 링크(공개된 영상·글의 제목과 찾은 장소)는 분석한 사람 정보 없이 "모두가 찾은 링크" 목록에 보입니다.',
    ],
  },
  {
    title: '외부 서비스',
    icon: 'link',
    accent: 'night',
    body: [
      '한국관광공사 국문관광정보 OpenAPI(장소, 축제), 카카오(로그인, 지도, 길찾기, 공유), Apple(iOS 앱 로그인), Google(로그인), 국토교통부 TAGO(시외버스, 열차 시간표)를 이용합니다. 각 서비스는 자체 개인정보 정책을 따릅니다.',
    ],
  },
  {
    title: '문의',
    icon: 'bell',
    accent: 'ink',
    body: ['강원 플랜잇 운영자: wodyd1318@naver.com', '시행일: 2026년 8월 24일 / 최근 수정: 2026년 9월 17일 (하루 분석 횟수 기록, 모두가 찾은 링크 목록 추가)'],
  },
]

/** 개인정보 처리방침 및 이용 안내 */
export default function PrivacyPage() {
  return (
    <div className="pb-10">
      <TopBar title="데이터 및 개인정보" back />
      <div className="px-5 pt-2">
        <p className="text-[13.5px] leading-relaxed text-ink-500">
          강원 플랜잇은 꼭 필요한 정보만 받고, 원본 영상은 저장하지 않습니다.
        </p>
        {SECTIONS.map((s) => (
          <CardSection
            key={s.title}
            className="mt-4"
            icon={s.icon}
            accent={s.accent}
            title={s.title}
          >
            <ul className="space-y-2">
              {s.body.map((line) => (
                <li key={line} className="flex gap-2 text-[13.5px] leading-relaxed text-ink-700">
                  <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-ink-300" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </CardSection>
        ))}
      </div>
    </div>
  )
}
