const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        // Defined for both themes in globals.css
        ['page', 'sheet', 'sunken', 'line', 'ink', 'body', 'faint', 'accent', 'on-accent', 'marker', 'on-marker', 'current', 'crack', 'warn', 'safe', 'night'].map(
          (name) => [name, token(name)]
        )
      ),
      borderRadius: { DEFAULT: '5px', md: '6px', lg: '8px', xl: '12px', '2xl': '12px' },
      fontFamily: {
        display: ['"Exo 2 Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Schibsted Grotesk Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
    },
  },
};
