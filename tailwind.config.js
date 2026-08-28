/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // 터치 기기에서 hover: 스타일이 탭 후 그대로 남는 것을 막습니다
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        /* 종이 바탕 — 순백 대신 따뜻한 오프화이트. 흰 카드가 확실히 떠 보이게 한 단계 낮춥니다 */
        paper: '#f2eee2',
        /* 카드 위에 얹는 아주 옅은 종이 (구역 구분용) */
        parchment: '#faf7f0',
        /* 잉크 — 따뜻한 기운의 회색 한 계열만 */
        ink: {
          900: '#1b1f1a',
          800: '#2f3530',
          700: '#4b524c',
          500: '#6f766f',
          300: '#9aa19a',
          200: '#d3d0c6',
          100: '#e6e3d9',
          50: '#efece4',
        },
        /* 숲 — 포인트 1색 */
        brand: {
          50: '#e9efe9',
          100: '#d4e2d8',
          200: '#b0cbb9',
          300: '#7fae93',
          400: '#3f7a63',
          500: '#1b4d3c',
          600: '#16402f',
          700: '#103023',
          900: '#0a1f16',
        },
        /* 앰버 — 강조(별점·추천·번호)에만 조금 */
        amber: {
          50: '#faf2e3',
          100: '#f3e4cd',
          300: '#e3bd7f',
          500: '#c9852b',
          600: '#a86c1f',
          700: '#85541a',
        },
        coral: {
          50: '#fff1f1',
          100: '#ffdede',
          300: '#ff8a8a',
          500: '#f04452',
          600: '#d6323f',
        },
        sand: {
          50: '#fbf8f3',
          100: '#f5eee2',
          300: '#e6d5b8',
          500: '#c79a4b',
          700: '#8e6a26',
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
        card: '0 1px 2px rgba(47,42,28,.05), 0 8px 24px -14px rgba(47,42,28,.28)',
        lift: '0 2px 4px rgba(47,42,28,.05), 0 18px 34px -18px rgba(47,42,28,.34)',
        glow: '0 10px 30px -12px rgba(27,77,60,.45)',
        sheet: '0 -8px 40px -12px rgba(27,31,26,.22)',
        app: '0 0 80px rgba(27,31,26,.10)',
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
