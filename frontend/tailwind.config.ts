import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'monospace'],
      },
      colors: {
        canvas: 'var(--canvas)',
        panel: 'var(--panel)',
        subtle: 'var(--subtle)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        brand: 'var(--brand)',
        tint: 'var(--tint)',
        warning: 'var(--warning)',
        caution: 'var(--caution)',
        danger: 'var(--danger)',
        alert: 'var(--alert)',
      },
    },
  },
  plugins: [],
};

export default config;
