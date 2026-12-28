const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        // Defined for both themes in globals.css
        ['page', 'sheet', 'sunken', 'line', 'ink', 'body', 'faint', 'accent', 'on-accent', 'spark', 'current', 'crack', 'warn', 'safe', 'night'].map(
          (name) => [name, token(name)]
        )
      ),
      fontFamily: {
        display: ['"Red Hat Display Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Red Hat Text Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
    },
  },
};
