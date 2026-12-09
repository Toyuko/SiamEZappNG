// Colours come from lib/theme/tokens.ts, the single source of truth (see the siamez-ui skill).
// Tailwind loads this config through jiti, which compiles the TypeScript tokens file on require.
const { accentForeground, siam, surfaces } = require('./lib/theme/tokens');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require('nativewind/preset')],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}', './screens/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: surfaces.background,
        foreground: surfaces.textPrimary,
        muted: surfaces.textSecondary,
        border: surfaces.border,
        card: surfaces.card,
        'accent-foreground': accentForeground,
        siam: {
          blue: { ...siam.blue },
          yellow: { ...siam.yellow },
          gray: { ...siam.gray },
        },
      },
    },
  },
  plugins: [],
};
