/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#F8FAFC',
        secondary: '#FFFFFF',
        tertiary: '#F1F5F9',
        elevated: '#FFFFFF',
        card: '#FFFFFF',
        border: '#E2E8F0',
        'border-light': '#F1F5F9',
        primaryText: '#1E293B',
        secondaryText: '#475569',
        mutedText: '#64748B',
        accent: {
          DEFAULT: '#0F172A',
          hover: '#1E293B',
          light: '#334155',
        },
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
        info: '#2563EB',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
