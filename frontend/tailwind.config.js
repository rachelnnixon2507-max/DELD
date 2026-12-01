/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#000000',
        graphite: '#292d30',
        bone: '#f0f0f0',
        ash: '#a1a4a5',
        smoke: '#abafb4',
        iron: '#6e727a',
        charcoal: '#464a4d',
        iris: '#9281f7',
        'iris-glow': '#baa7ff',
        signal: '#3b9eff',
        sky: '#70b8ff',
        pulse: '#3ad389',
        alarm: '#ff9592',
        crimson: '#ff6465',
        amber: '#ffca16',
        'amber-glow': '#ffd60a',
        'surface-lift': '#0b0e14',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        domaine: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        control: '6px',
        card: '16px',
        panel: '24px',
      },
    },
  },
  plugins: [],
};
