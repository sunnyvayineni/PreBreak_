const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        // Defined for both themes in globals.css
        ['page', 'sheet', 'sunken', 'line', 'ink', 'body', 'faint', 'violet', 'on-violet', 'current', 'crack', 'warn', 'safe', 'night'].map(
          (name) => [name, token(name)]
        )
      ),
      fontFamily: {
        sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
    },
  },
};
