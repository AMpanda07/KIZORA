import { join } from 'path';

export default {
  content: [
    './index.html',
    './src/**/*.{jsx,tsx,js,ts,jsx,tsx}',
  ],
  safelist: [
    // Dynamic CSS variables
    { pattern: /^bg-\[var\(--.*\)\]$/ },
    { pattern: /^text-\[var\(--.*\)\]$/ },
    { pattern: /^border-\[var\(--.*\)\]$/ },
    { pattern: /^from-purple-\d+$/ },
    { pattern: /^to-indigo-\d+$/ },
    { pattern: /^fill-current$/ },
    // Purple palette utilities (Aniraku-style dark glass theme)
    { pattern: /^bg-purple-\d+$/ },
    { pattern: /^text-purple-\d+$/ },
    { pattern: /^border-purple-\d+$/ },
    { pattern: /^divide-purple-\d+$/ },
    { pattern: /^ring-purple-\d+$/ },
    // Other color utilities used dynamically
    { pattern: /^text-yellow-\d+$/ },
    { pattern: /^bg-yellow-\d+$/ },
    { pattern: /^border-yellow-\d+$/ },
    { pattern: /^bg-green-\d+$/ },
    { pattern: /^text-green-\d+$/ },
    { pattern: /^bg-red-\d+$/ },
    { pattern: /^text-red-\d+$/ },
    { pattern: /^bg-gray-\d+$/ },
    { pattern: /^text-gray-\d+$/ },
    { pattern: /^border-gray-\d+$/ },
    // Utility classes used dynamically
    'animate-spin',
    'animate-pulse',
    'animate-fade-in',
    'animate-slide-up',
    'animate-slide-down',
    // Arbitrary value aspect ratios
    { pattern: /^aspect-\[2\/3\]$/ },
    { pattern: /^aspect-\[16\/9\]$/ },
    { pattern: /^aspect-\[1\/1\]$/ },
    { pattern: /^w-\d+$/ },
    { pattern: /^h-\d+$/ },
  ],
  theme: {
    extend: {
      colors: {
        // CSS variable fallback colors for development
        primary: 'var(--color-primary-accent, #EF5F18)',
        accent: 'var(--color-global-accent, #EF5F18)',
        card: 'var(--color-global-card, #2A1D6E)',
        surface: 'var(--color-global-surface, #221756)',
        text: 'var(--color-global-text, #FFFFFF)',
        'text-muted': 'var(--color-global-text-muted, #C7C2E8)',
        border: 'var(--color-global-border-color, #3D2E8C)',
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      spacing: {
        'safe': 'env(safe-area-inset-bottom, 0)',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        glow: '0 0 40px -8px #EF5F1899',
      },
      animation: {
        'slide-up': 'slideUp 0.2s ease-out forwards',
        'slide-down': 'slideDown 0.2s ease-out forwards',
        'fade-in': 'fadeIn 0.2s ease-out forwards',
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          'to': { opacity: '1' },
        },
      },
    },
  },
  plugins: [
    // Line clamp for truncating text
    function({ addBase }) {
      addBase({
        '.line-clamp-1': {
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '1',
          'overflow': 'hidden',
        },
        '.line-clamp-2': {
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '2',
          'overflow': 'hidden',
        },
        '.line-clamp-3': {
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '3',
          'overflow': 'hidden',
        },
      });
    },
  ],
  darkMode: ['class', '[data-theme="dark"]'],
};