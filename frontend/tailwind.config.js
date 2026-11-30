/**
 * Design tokens (same theme as the original single-file design).
 * Used only by the CI step that compiles src/styles/app.css; the app does not
 * depend on Tailwind at runtime or build time.
 */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        brand: { 50: '#fff1f2', 100: '#ffe4e6', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c' },
        accent: { 50: '#fdf4ff', 500: '#d946ef', 600: '#c026d3' },
      },
    },
  },
  plugins: [],
};
