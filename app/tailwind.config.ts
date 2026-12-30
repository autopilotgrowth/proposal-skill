import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

// Dark-mode proposal design tokens
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#06070B',
        'ink-2': '#0A0C14',
        'ink-3': '#10131E',
        'card-pdf': '#0D1018',
        amber: { DEFAULT: '#F5A524', bright: '#FBBF24', text: '#FBBF24', deep: '#B45309' },
        slateSeries: '#64748B',
        electric: '#22D3EE',
        signal: '#34D399',
        alert: '#FB7185',
        machine: '#A78BFA',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-inter)', 'sans-serif'],
        // Labels use the body font (no typewriter capitals). `font-mono` stays as an alias
        // so older markup and the screen.css hooks keyed on it can never bring the monospace face back.
        mono: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        micro: ['var(--apg-text-micro)', { lineHeight: '1.35' }],
        label: ['var(--apg-text-label)', { lineHeight: '1.38' }],
        'body-sm': ['var(--apg-text-body-sm)', { lineHeight: '1.5' }],
        body: ['var(--apg-text-body)', { lineHeight: '1.62' }],
        lede: ['var(--apg-text-lede)', { lineHeight: '1.68' }],
        h3: ['var(--apg-text-h3)', { lineHeight: '1.22' }],
        h2: ['var(--apg-text-h2)', { lineHeight: '1.12' }],
        h1: ['var(--apg-text-h1)', { lineHeight: '1.04' }],
        kpi: ['var(--apg-text-kpi)', { lineHeight: '1.0' }],
      },
      keyframes: {
        drift1: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(40px,-60px) scale(1.08)' } },
        drift2: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(-50px,40px) scale(0.94)' } },
        drift3: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(30px,50px) scale(1.05)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        pulseRing: { '0%': { transform: 'scale(0.9)', opacity: '0.7' }, '100%': { transform: 'scale(2.2)', opacity: '0' } },
      },
      animation: {
        drift1: 'drift1 24s ease-in-out infinite',
        drift2: 'drift2 30s ease-in-out infinite',
        drift3: 'drift3 27s ease-in-out infinite',
        marquee: 'marquee 45s linear infinite',
        pulseRing: 'pulseRing 2.4s ease-out infinite',
      },
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      addVariant('pdf', 'html.pdf-mode &')
    }),
  ],
}
export default config
