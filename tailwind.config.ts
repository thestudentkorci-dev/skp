import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { purple: '#7C3AED', pink: '#EC4899', bg: '#FDF2F8' },
      },
      maxWidth: { app: '480px' },
      keyframes: {
        skpSpin: { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } },
        skpPulse: { '0%,100%': { opacity: '0.35' }, '50%': { opacity: '1' } },
      },
      animation: {
        'skp-spin': 'skpSpin 1.1s linear infinite',
        'skp-pulse': 'skpPulse 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
