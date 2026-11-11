import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
          hover: 'var(--primary-hover)',
          subtle: 'var(--primary-subtle)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        // Campaign-specific semantic tokens
        charity: {
          DEFAULT: 'var(--charity)',
          foreground: 'var(--charity-foreground)',
          hover: 'var(--charity-hover)',
          subtle: 'var(--charity-subtle)',
          border: 'var(--charity-border)',
        },
        streamer: {
          DEFAULT: 'var(--streamer)',
          foreground: 'var(--streamer-foreground)',
          hover: 'var(--streamer-hover)',
          subtle: 'var(--streamer-subtle)',
          border: 'var(--streamer-border)',
        },
        amber: {
          DEFAULT: 'var(--amber-warm)',
          text: 'var(--amber-text)',
          subtle: 'var(--amber-subtle)',
          border: 'var(--amber-border)',
        },
        studio: {
          bg: 'var(--studio-bg)',
          surface: 'var(--studio-surface)',
          border: 'var(--studio-border)',
          text: 'var(--studio-text)',
          muted: 'var(--studio-muted)',
          accent: 'var(--studio-accent)',
        },
        // Warm Stone Scale for organic tactile depth
        stone: {
          50: '#FAF8F5',
          100: '#F2ECE1',
          200: '#E2DBD0',
          300: '#C8BFB0',
          400: '#A8A096',
          500: '#78716C',
          600: '#544E48',
          700: '#44403C',
          800: '#292524',
          900: '#1C1917',
          950: '#161413',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.5s infinite linear',
      },
    },
  },
  plugins: [],
};

export default config;
