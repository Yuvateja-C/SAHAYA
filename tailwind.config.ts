import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sahaya: {
          50: '#f4f9f8',
          100: '#e5f2f0',
          200: '#cce5e1',
          300: '#a3d1ca',
          400: '#71b5ab',
          500: '#4f9a8f',
          600: '#3c7c73',
          700: '#32635d',
          800: '#2c504b',
          900: '#27433f',
          950: '#142725',
        },
        warmth: {
          50: '#fdfbf7',
          100: '#f9f6ef',
          200: '#f1ebd8',
          300: '#e6dbbe',
          400: '#d7c49d',
          500: '#c7ac7e',
          600: '#b69466',
          700: '#987752',
          800: '#7c6145',
          900: '#664f3a',
          950: '#37291d',
        },
        canvas: {
          light: '#fbfaf7',
          card: '#ffffff',
          dark: '#0f172a',
          darkCard: '#1e293b',
        }
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Generous, large accessible scales for older adults
        'base-accessible': ['1.125rem', { lineHeight: '1.75rem' }],
        'lg-accessible': ['1.25rem', { lineHeight: '1.875rem' }],
        'xl-accessible': ['1.5rem', { lineHeight: '2.125rem' }],
        '2xl-accessible': ['1.875rem', { lineHeight: '2.375rem' }],
        '3xl-accessible': ['2.25rem', { lineHeight: '2.75rem' }],
      },
      minHeight: {
        'touch': '48px',
      },
      minWidth: {
        'touch': '48px',
      }
    },
  },
  plugins: [],
};

export default config;
