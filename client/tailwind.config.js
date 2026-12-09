import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mv: {
          bg: '#130F1D',
          surface: '#211A32',
          card: '#302448',
          primary: '#6542C7',
          secondary: '#8B70E8',
          text: '#FFFFFF',
          muted: '#AAA0BB',
          success: '#39C982',
          danger: '#ED5B70',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 30px rgba(101, 66, 199, 0.35)',
        card: '0 12px 32px rgba(7, 4, 15, 0.45)',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        metrovault: {
          primary: '#6542C7',
          'primary-content': '#FFFFFF',
          secondary: '#8B70E8',
          'secondary-content': '#FFFFFF',
          accent: '#39C982',
          'accent-content': '#091B12',
          neutral: '#302448',
          'neutral-content': '#FFFFFF',
          'base-100': '#130F1D',
          'base-200': '#211A32',
          'base-300': '#302448',
          'base-content': '#FFFFFF',
          info: '#38BDF8',
          success: '#39C982',
          warning: '#F59E0B',
          error: '#ED5B70',
        },
      },
    ],
  },
};
