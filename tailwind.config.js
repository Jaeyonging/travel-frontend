import plugin from 'tailwindcss/plugin'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // 터치 기기에서 hover: 스타일이 탭 후 그대로 남는 것을 막습니다
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        /*
         * 2026-11 리디자인 "솔숲 민트" — 밝은 청록 한 색.
         * 바탕은 민트가 아주 옅게 도는 흰색, 그 위에 흰 카드가 청록빛 그림자로 살짝 뜬다.
         * 회색도 전부 같은 청록 기를 머금어서 사진 말고는 색이 따로 놀지 않는다.
         */
        paper: '#f4faf8',
        parchment: '#eaf5f1',
        ink: {
          900: '#0f2b27',
          800: '#1d3d38',
          700: '#38544f',
          500: '#6f8985',
          300: '#a5bab6',
          200: '#d9ebe6',
          100: '#e6f2ee',
          50: '#eff8f5',
        },
        /* 민트 — UI가 쓰는 유일한 강조색. 500은 큰 버튼 채움, 글자·작은 채움은 600 */
        brand: {
          50: '#e3f5f0',
          100: '#c9ece3',
          200: '#9adccc',
          300: '#5cc7b0',
          400: '#1fb399',
          500: '#00a388',
          600: '#008a73',
          700: '#006f5d',
          900: '#00463b',
        },
        /* sun·forest 는 흑백 시안 때 쓰던 이름 — 같은 민트를 가리키게 해 둔다 (새 코드는 brand 를 쓴다) */
        sun: { 50: '#e3f5f0', 100: '#c9ece3', 300: '#5cc7b0', 500: '#00a388', 600: '#008a73', 700: '#006f5d' },
        forest: { 50: '#e3f5f0', 100: '#c9ece3', 300: '#5cc7b0', 500: '#00a388', 600: '#008a73' },
        amber: {
          50: '#fff7e6',
          100: '#ffecc2',
          300: '#ffd27a',
          500: '#d9920f',
          600: '#b3760a',
          700: '#8a5a06',
        },
        coral: {
          50: '#fff1f0',
          100: '#ffdedb',
          300: '#ff9c94',
          500: '#f0554a',
          600: '#d63d33',
        },
        sand: {
          50: '#faf6ef',
          100: '#f1e8d9',
          300: '#ddc9a6',
          500: '#a9803a',
          700: '#7a5c25',
        },
        sea: {
          50: '#eaf3fb',
          100: '#d3e6f6',
          300: '#87b9e3',
          500: '#2f80d0',
          600: '#2468ad',
          700: '#1b4f85',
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
      /* 모서리는 넉넉히 둥글게 — 사진과 카드가 포근해 보이게 */
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
        '3xl': '24px',
      },
      fontFamily: {
        display: ['Wanted Sans Variable', 'Wanted Sans', 'Apple SD Gothic Neo', 'sans-serif'],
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
        /* 그림자에도 청록 기를 넣는다 — 회색 그림자는 민트 바탕 위에서 때 탄 것처럼 보인다 */
        card: '0 10px 30px -14px rgba(0,110,90,.25), 0 0 0 1px rgba(0,110,90,.06)',
        lift: '0 14px 34px -14px rgba(0,110,90,.32), 0 0 0 1px rgba(0,110,90,.07)',
        glow: '0 8px 18px -8px rgba(0,163,136,.45)',
        sheet: '0 -8px 30px -12px rgba(0,70,59,.22)',
        app: '0 0 60px rgba(0,70,59,.08)',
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
  // tablet: — 아이패드·안드로이드 태블릿에서만 (lib/tablet.ts 가 <html> 에 .tablet 을 붙인다). 데스크톱은 해당 없음
  plugins: [plugin(({ addVariant }) => addVariant('tablet', '.tablet &'))],
}
