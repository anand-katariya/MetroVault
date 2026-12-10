import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mv: {
          bg: '#14101D',
          surface: '#211B31',
          card: '#2A223F',
          border: '#352B50',
          primary: '#714BE4',
          secondary: '#8E6FF7',
          text: '#FFFFFF',
          muted: '#9D94B3',
          success: '#39C982',
          danger: '#DE7448',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        tabletop: '0 12px 32px rgba(7, 4, 15, 0.45)',
        tile: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        elevated: '0 20px 50px rgba(6, 3, 14, 0.65)',
        token: '0 4px 10px rgba(0, 0, 0, 0.6)',
        glow: '0 0 24px rgba(113, 75, 228, 0.45)',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        metrovault: {
          primary: '#714BE4',
          'primary-content': '#FFFFFF',
          secondary: '#8E6FF7',
          'secondary-content': '#FFFFFF',
          accent: '#39C982',
          'accent-content': '#091B12',
          neutral: '#2A223F',
          'neutral-content': '#FFFFFF',
          'base-100': '#14101D',
          'base-200': '#211B31',
          'base-300': '#2A223F',
          'base-content': '#FFFFFF',
          info: '#38BDF8',
          success: '#39C982',
          warning: '#F59E0B',
          error: '#DE7448',
        },
      },
    ],
  },
};
