import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mv: {
          bg: '#F8F5EC',
          surface: '#FFFFFF',
          navy: '#202B46',
          teal: '#39BFA5',
          coral: '#FF806B',
          gold: '#FFC857',
          lavender: '#A994F5',
          text: '#273047',
          muted: '#788095',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Fredoka', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        tabletop: '0 10px 28px -6px rgba(32, 43, 70, 0.12), 0 2px 6px rgba(32, 43, 70, 0.06)',
        tile: '0 2px 6px rgba(32, 43, 70, 0.08)',
        elevated: '0 20px 44px -12px rgba(32, 43, 70, 0.18)',
        token: '0 4px 10px rgba(32, 43, 70, 0.28)',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        metrovault: {
          primary: '#202B46',
          'primary-content': '#FFFFFF',
          secondary: '#39BFA5',
          'secondary-content': '#FFFFFF',
          accent: '#FFC857',
          'accent-content': '#202B46',
          neutral: '#273047',
          'neutral-content': '#FFFFFF',
          'base-100': '#F8F5EC',
          'base-200': '#FFFFFF',
          'base-300': '#EDE8DA',
          'base-content': '#273047',
          info: '#A994F5',
          success: '#39BFA5',
          warning: '#FFC857',
          error: '#FF806B',
        },
      },
    ],
  },
};
