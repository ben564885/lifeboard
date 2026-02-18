import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'sans-serif']
      },
      colors: {
        surface: {
          50: '#fafafb',
          100: '#f3f4f6',
          200: '#e7eaf0'
        },
        accent: {
          400: '#71b9ff',
          500: '#4aa6ff',
          600: '#2f8ff0'
        }
      },
      boxShadow: {
        glass: '0 10px 40px rgba(130, 149, 167, 0.18)',
        soft: '0 8px 20px rgba(45, 84, 120, 0.08)'
      },
      backdropBlur: {
        xs: '2px'
      }
    }
  },
  plugins: []
} satisfies Config;
