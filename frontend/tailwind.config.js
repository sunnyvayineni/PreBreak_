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
      // Nearly square, on purpose
      borderRadius: { DEFAULT: '3px', md: '3px', lg: '3px', xl: '4px', '2xl': '4px' },
      fontFamily: {
        sans: ['"Schibsted Grotesk Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
    },
  },
};
