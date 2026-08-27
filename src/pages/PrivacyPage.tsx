import { TopBar } from '@/components/layout'

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '수집하는 정보',
    body: [
      '카카오 로그인 시 카카오가 제공하는 닉네임과 프로필 이미지만 받습니다. 이메일, 전화번호, 생년월일은 요청하지 않습니다.',
      '게스트로 시작하면 임의의 게스트 ID만 만들어지며 24시간 뒤 자동으로 지워집니다.',
      '담은 곳, 분석한 SNS 링크, 만든 일정은 로그인한 계정에 연결해 저장합니다. 로그인하지 않으면 이 기기 브라우저에만 남습니다.',
    ],
  },
  {
    title: '저장하지 않는 것',
    body: [
      'SNS 영상 원본, 댓글, 시청 기록은 저장하지 않습니다. 영상의 제목, 설명, 썸네일 주소와 거기서 찾은 장소 이름만 보관합니다.',
      '위치 정보는 지도 표시와 길찾기에만 쓰이고 서버에 기록하지 않습니다.',
    ],
  },
  {
    title: '이용 목적',
    body: [
      '여행 일정 생성과 담은 곳 동기화, 카카오톡 공유 링크 생성에만 사용합니다.',
      '광고나 제3자 마케팅에 제공하지 않습니다.',
    ],
  },
  {
    title: '보관 기간과 삭제',
    body: [
      '계정에 연결된 데이터는 탈퇴 요청 시 즉시 삭제합니다. 삭제를 원하면 아래 연락처로 카카오 닉네임과 함께 알려주세요.',
      '분석한 SNS 링크의 장소 매칭 결과는 다른 사용자가 같은 링크를 붙여넣을 때 재사용하기 위해 링크 단위로만 보관합니다. 누가 분석했는지는 남기지 않습니다.',
    ],
  },
  {
    title: '외부 서비스',
    body: [
      '한국관광공사 국문관광정보 OpenAPI(장소, 축제), 카카오(로그인, 지도, 길찾기, 공유), 국토교통부 TAGO(시외버스, 열차 시간표)를 이용합니다. 각 서비스는 자체 개인정보 정책을 따릅니다.',
    ],
  },
  {
    title: '문의',
    body: ['강원 플랜잇 운영자: wodyd1318@naver.com', '시행일: 2026년 8월 24일'],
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
          <section key={s.title} className="surface mt-4 p-4">
            <h2 className="text-[15px] font-extrabold tracking-tight">{s.title}</h2>
            <ul className="mt-2 space-y-2">
              {s.body.map((line) => (
                <li key={line} className="flex gap-2 text-[13.5px] leading-relaxed text-ink-700">
                  <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-ink-300" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
