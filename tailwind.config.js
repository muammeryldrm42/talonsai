/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'neon': '#00ffe0',
        'neon-dim': '#00ffe033',
        'acid': '#aaff00',
        'void': '#030308',
        'void-2': '#07070f',
        'void-3': '#0c0c18',
        'panel': '#0f0f1a',
        'border-dim': '#1a1a2e',
        'border-bright': '#2a2a4a',
      },
      fontFamily: {
        'display': ['Syne', 'system-ui', 'sans-serif'],
        'body': ['IBM Plex Sans', 'system-ui', 'sans-serif'],
        'mono': ['IBM Plex Mono', 'monospace'],
      },
      animation: {
        'cursor-blink': 'blink 1s step-end infinite',
        'pulse-neon': 'pulseNeon 3s ease-in-out infinite',
        'fade-up': 'fadeUp 0.4s ease-out forwards',
        'scan': 'scan 6s linear infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        blink: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0 } },
        pulseNeon: {
          '0%,100%': { boxShadow: '0 0 8px #00ffe033, 0 0 24px #00ffe011' },
          '50%': { boxShadow: '0 0 20px #00ffe066, 0 0 60px #00ffe022' },
        },
        fadeUp: {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to:   { opacity: 1, transform: 'translateY(0)' },
        },
        scan: {
          '0%': { top: '-2px' },
          '100%': { top: '100vh' },
        },
      },
    },
  },
  plugins: [],
}
