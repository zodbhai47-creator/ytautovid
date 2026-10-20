/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#07070a',
        panel: { DEFAULT: '#101017', alt: '#15151f', raised: '#191926' },
        line: { DEFAULT: '#2a2a3a', bright: '#3b3b52' },
        accent: { DEFAULT: '#A855F7', soft: '#C084FC', dim: 'rgba(168,85,247,0.12)' },
        success: '#84CC16',
        warning: '#F5A524',
        danger: '#F43F5E',
        content: { DEFAULT: '#ECECF4', muted: '#9A9AAF', faint: '#808096' },
      },
      fontFamily: {
        sans: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(168,85,247,0.35), 0 8px 40px -8px rgba(168,85,247,0.55)',
        'glow-sm': '0 0 24px -6px rgba(168,85,247,0.55)',
        panel: '0 24px 60px -30px rgba(0,0,0,0.9)',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out both',
        'slide-up': 'slide-up 220ms cubic-bezier(0.22,1,0.36,1) both',
        'scale-in': 'scale-in 160ms cubic-bezier(0.22,1,0.36,1) both',
        'slide-in': 'slide-in 220ms cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 1.6s infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
      backgroundImage: {
        'accent-sheen': 'linear-gradient(180deg, #C084FC 0%, #A855F7 55%, #7E22CE 100%)',
        'panel-sheen': 'linear-gradient(180deg, rgba(255,255,255,0.035), rgba(255,255,255,0))',
      },
    },
  },
  plugins: [],
}
