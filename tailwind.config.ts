import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './index.html',
    './frontend/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B1118',
        card: '#121A23',
        elevated: '#1B2530',
        border: 'rgba(255, 255, 255, 0.08)',
        surface: {
          base: '#0B1118',
          card: '#121A23',
          elevated: '#1B2530',
        },
      },
      borderRadius: {
        DEFAULT: '18px',
        card: '18px',
        lg: '18px',
        xl: '18px',
        '2xl': '18px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Space Grotesk', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      spacing: {
        '18': '4.5rem',
      },
      boxShadow: {
        soft: '0 8px 24px -4px rgba(0, 0, 0, 0.45), 0 2px 6px -2px rgba(0, 0, 0, 0.3)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.4), 0 2px 6px -1px rgba(0, 0, 0, 0.3)',
        elevated: '0 16px 36px -6px rgba(0, 0, 0, 0.6), 0 4px 12px -2px rgba(0, 0, 0, 0.4)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
        smooth: '200ms',
      },
    },
  },
  plugins: [],
};

export default config;
