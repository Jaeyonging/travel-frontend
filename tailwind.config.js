/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // 터치 기기에서 hover: 스타일이 탭 후 그대로 남는 것을 막습니다
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        /*
         * 바탕 — 색기 없는 뉴트럴 오프화이트.
         * 예전 #f2eee2는 노란기가 강해 화면 전체가 누렇고 탁해 보였고,
         * 사진·음식 썸네일 색까지 같이 물들었다. 흰 카드와의 대비만 남기고 색은 뺀다.
         */
        paper: '#f7f7f5',
        /* 카드 안에서 한 단계 더 눕히는 면 (머리글·보조 영역) */
        parchment: '#fbfbfa',
        /* 잉크 — 따뜻함/차가움 어느 쪽으로도 기울지 않는 중립 회색 한 계열 */
        ink: {
          900: '#17181a',
          800: '#2c2e31',
          700: '#4a4d51',
          500: '#6b6f72',
          300: '#a1a5a8',
          200: '#e3e3df',
          100: '#ededea',
          50: '#f5f5f3',
        },
        /* 숲 — UI가 쓰는 유일한 강조색. 선택 상태·주요 버튼·링크가 전부 이 색이다 */
        brand: {
          50: '#edf3ef',
          100: '#d8e6dd',
          200: '#aecdba',
          300: '#7cae93',
          400: '#3f7a63',
          500: '#1b4d3c',
          600: '#16402f',
          700: '#103023',
          900: '#0a1f16',
        },
        /*
         * 아래 네 색은 UI 구조(머리띠·버튼·선택 상태)에 쓰지 않는다.
         * 장소 분류를 알려주는 작은 점과 경고 상태에만 남긴다.
         */
        amber: {
          50: '#fbf5e9',
          100: '#f4e7d2',
          300: '#e0bd85',
          500: '#b8801f',
          600: '#996a19',
          700: '#7a5414',
        },
        coral: {
          50: '#fdf1f1',
          100: '#f9dcdc',
          300: '#f08e8e',
          500: '#dc4350',
          600: '#c2333f',
        },
        sand: {
          50: '#faf6ef',
          100: '#f1e8d9',
          300: '#ddc9a6',
          500: '#a9803a',
          700: '#7a5c25',
        },
        sea: {
          50: '#eaf1f4',
          100: '#d3e2e9',
          300: '#87b4c6',
          500: '#1f6f8b',
          600: '#185a71',
          700: '#124657',
        },
        night: {
          50: '#eeeff4',
          100: '#dcdfe9',
          300: '#98a1bb',
          500: '#404b6d',
          600: '#333d59',
          700: '#272f45',
        },
      },
      fontFamily: {
        display: ['Paperlogy', 'Wanted Sans Variable', 'Wanted Sans', 'Apple SD Gothic Neo', 'sans-serif'],
        sans: [
          'Wanted Sans Variable',
          'Wanted Sans',
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        /*
         * 그림자는 중립 회색. 예전엔 갈색을 머금고 있어서 카드 둘레가 누렇게 번졌다.
         * 세기도 한 단계 낮춘다 — 바탕이 거의 흰색이라 옅은 그림자로도 충분히 떠 보인다.
         */
        card: '0 1px 2px rgba(20,21,23,.04), 0 6px 16px -10px rgba(20,21,23,.16)',
        lift: '0 1px 3px rgba(20,21,23,.05), 0 12px 24px -14px rgba(20,21,23,.22)',
        glow: '0 6px 16px -8px rgba(27,77,60,.3)',
        sheet: '0 -6px 28px -10px rgba(20,21,23,.16)',
        app: '0 0 60px rgba(20,21,23,.07)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(.22,1,.36,1)',
        'out-expo': 'cubic-bezier(.16,1,.3,1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'backdrop-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'backdrop-out': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'sheet-down': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'draw-line': {
          '0%': { strokeDashoffset: '900' },
          '100%': { strokeDashoffset: '0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        /* 표지 사진이 아주 천천히 밀려 들어오는 느낌 */
        'ken-burns': {
          '0%': { transform: 'scale(1.02) translate3d(0,0,0)' },
          '100%': { transform: 'scale(1.12) translate3d(-1.5%,-1.5%,0)' },
        },
        /* 스켈레톤 반짝임 */
        shimmer: {
          '0%': { backgroundPosition: '-140% 0' },
          '100%': { backgroundPosition: '240% 0' },
        },
        /* 점선 경로가 흘러가는 느낌 */
        'dash-flow': {
          '0%': { strokeDashoffset: '0' },
          '100%': { strokeDashoffset: '-28' },
        },
        /* 지도 핀이 톡 떨어짐 */
        'pin-drop': {
          '0%': { opacity: '0', transform: 'translateY(-10px) scale(.8)' },
          '60%': { opacity: '1', transform: 'translateY(2px) scale(1.04)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        /* 목록 항목이 차례로 올라옴 */
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(9px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        /* 강조 링이 한 번 퍼짐 */
        ripple: {
          '0%': { opacity: '.5', transform: 'scale(.75)' },
          '100%': { opacity: '0', transform: 'scale(1.7)' },
        },
        /* 상단 토스트 */
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(-130%) scale(.94)' },
          '60%': { opacity: '1' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-out': {
          '0%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(-130%) scale(.94)' },
        },
        /* 화면 전환 */
        /* 투명도는 건드리지 않습니다. 화면 전체가 다시 그려져 하단 바가 늦게 채워집니다 */
        'page-push': {
          '0%': { transform: 'translate3d(28px,0,0)' },
          '100%': { transform: 'translate3d(0,0,0)' },
        },
        'page-pop': {
          '0%': { transform: 'translate3d(-28px,0,0)' },
          '100%': { transform: 'translate3d(0,0,0)' },
        },
        'page-fade': {
          '0%': { opacity: '0', transform: 'translate3d(0,8px,0) scale(.994)' },
          '100%': { opacity: '1', transform: 'translate3d(0,0,0) scale(1)' },
        },
        /* 탭 아이콘 */
        'tab-pop': {
          '0%': { transform: 'scale(.82)' },
          '55%': { transform: 'scale(1.16)' },
          '100%': { transform: 'scale(1)' },
        },
        'badge-pop': {
          '0%': { transform: 'scale(.4)', opacity: '0' },
          '60%': { transform: 'scale(1.2)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up .4s cubic-bezier(.2,.7,.3,1) both',
        'sheet-up': 'sheet-up .34s cubic-bezier(.22,1,.36,1) both',
        'backdrop-in': 'backdrop-in .25s ease-out both',
        'backdrop-out': 'backdrop-out .24s ease-in both',
        'sheet-down': 'sheet-down .26s cubic-bezier(.4,0,1,1) both',
        'draw-line': 'draw-line 1.3s ease-out both',
        float: 'float 3s ease-in-out infinite',
        'ken-burns': 'ken-burns 22s ease-in-out infinite alternate both',
        shimmer: 'shimmer 1.6s linear infinite',
        'dash-flow': 'dash-flow 1.1s linear infinite',
        'pin-drop': 'pin-drop .5s cubic-bezier(.22,1,.36,1) both',
        'rise-in': 'rise-in .45s cubic-bezier(.16,1,.3,1) both',
        ripple: 'ripple 1.8s ease-out infinite',
        'toast-in': 'toast-in .42s cubic-bezier(.16,1,.3,1) both',
        'toast-out': 'toast-out .26s cubic-bezier(.4,0,1,1) both',
        'page-push': 'page-push .3s cubic-bezier(.22,1,.36,1)',
        'page-pop': 'page-pop .3s cubic-bezier(.22,1,.36,1)',
        'page-fade': 'page-fade .26s cubic-bezier(.22,1,.36,1)',
        'tab-pop': 'tab-pop .4s cubic-bezier(.22,1,.36,1)',
        'badge-pop': 'badge-pop .35s cubic-bezier(.22,1,.36,1)',
      },
    },
  },
  plugins: [],
}
