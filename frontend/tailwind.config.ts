import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Legacy dark-theme colors kept for backward compat
        space: {
          950: '#050816',
          900: '#0a0f1e',
          800: '#0d1629',
          700: '#111827',
        },
        electric: {
          400: '#22d3ee',
          500: '#0ea5e9',
          600: '#0284c7',
        },
        violet: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
        // Light theme semantic colors
        surface: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
        },
        accent: {
          50: '#eff6ff',
          100: '#dbeafe',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        // Warm palette
        sand: {
          50: '#FFFBF5',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
        },
        ember: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        },
        ocean: {
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
        },
        forest: {
          50: '#F0FDF4',
          500: '#22C55E',
          600: '#16A34A',
        },
      },
      fontFamily: {
        display: ['Plus Jakarta Sans', 'var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'aurora': 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(120,119,198,0.3), transparent), radial-gradient(ellipse 60% 40% at 80% 60%, rgba(14,165,233,0.2), transparent), radial-gradient(ellipse 50% 40% at 20% 80%, rgba(139,92,246,0.2), transparent)',
        'card-glow': 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.02) 100%)',
        'electric-gradient': 'linear-gradient(135deg, #0ea5e9 0%, #7c3aed 100%)',
        'gold-gradient': 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
        'blue-gradient': 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
        // Warm palette additions
        'warm-gradient': 'linear-gradient(135deg, #F97316 0%, #F59E0B 50%, #EF4444 100%)',
        'hero-overlay': 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.1) 100%)',
        'card-warm': 'linear-gradient(135deg, rgba(255,251,245,1) 0%, rgba(255,237,213,0.5) 100%)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'float-slow': 'float 8s ease-in-out 1s infinite',
        'aurora-shift': 'aurora-shift 8s ease-in-out infinite alternate',
        'shimmer': 'shimmer 2.5s linear infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
        'bounce-x': 'bounce-x 1s ease-in-out infinite',
        'ticker': 'ticker 20s linear infinite',
        // Warm palette additions
        'fade-slide-up': 'fade-slide-up 0.6s ease-out forwards',
        'hero-pan': 'hero-pan 15s ease-in-out infinite alternate',
        'marquee': 'marquee 30s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '33%': { transform: 'translateY(-12px) rotate(1deg)' },
          '66%': { transform: 'translateY(-6px) rotate(-1deg)' },
        },
        'aurora-shift': {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 20px rgba(37,99,235,0.3)' },
          '50%': { opacity: '0.85', boxShadow: '0 0 40px rgba(37,99,235,0.5)' },
        },
        'bounce-x': {
          '0%, 100%': { transform: 'translateX(0)' },
          '50%': { transform: 'translateX(4px)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        // Warm palette additions
        'fade-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'hero-pan': {
          '0%': { backgroundPosition: '50% 50%' },
          '100%': { backgroundPosition: '55% 55%' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 20px rgba(249,115,22,0.3)' },
          '50%': { opacity: '0.85', boxShadow: '0 0 40px rgba(249,115,22,0.6)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      boxShadow: {
        // Legacy
        'glow-blue': '0 0 40px rgba(14,165,233,0.4)',
        'glow-violet': '0 0 40px rgba(139,92,246,0.4)',
        'glow-gold': '0 0 40px rgba(245,158,11,0.4)',
        'glass': '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        // Light theme
        'soft': '0 2px 15px rgba(0,0,0,0.08)',
        'card': '0 1px 3px rgba(0,0,0,0.1), 0 8px 24px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 6px rgba(0,0,0,0.07), 0 16px 40px rgba(0,0,0,0.1)',
        'blue-glow': '0 4px 24px rgba(37,99,235,0.25)',
        // Warm palette additions
        'warm-glow': '0 4px 24px rgba(249, 115, 22, 0.3)',
        'amber-glow': '0 4px 24px rgba(245, 158, 11, 0.35)',
        'teal-glow': '0 4px 24px rgba(13, 148, 136, 0.3)',
        'hero-card': '0 8px 40px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.2)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}

export default config
