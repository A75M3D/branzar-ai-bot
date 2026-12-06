import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#1769E0', deep: '#104AA8', light: '#EAF3FF' },
        surface: '#F7FAFF',
        ink: '#14243A',
        muted: '#718096',
        line: '#E1EAF6',
      },
      fontFamily: { sans: ['var(--font-tajawal)', 'system-ui', 'sans-serif'] },
      boxShadow: {
        soft: '0 1px 2px rgba(20,36,58,.04), 0 8px 24px -8px rgba(23,105,224,.28)',
        card: '0 1px 2px rgba(20,36,58,.04), 0 4px 16px -6px rgba(20,36,58,.08)',
      },
      borderRadius: { '2xl': '1.25rem', '3xl': '1.75rem' },
    },
  },
  plugins: [],
}

export default config
