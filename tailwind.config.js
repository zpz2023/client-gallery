/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Pic-Time inspired color palette
        paper: "#ffffff",
        "paper-warm": "#fdfcfb",
        ink: "#1a1a1a",
        "ink-light": "#404040",
        muted: "#737373",
        "muted-light": "#a3a3a3",
        line: "#e5e5e5",
        "line-light": "#f5f5f5",
        heart: "#dc2626",
        accent: "#3b82f6",
        "accent-dark": "#2563eb",
        // Admin editor (Pixieset-style)
        brand: "#1fb895",
        "brand-dark": "#189c7e",
        "brand-soft": "#e8f7f3",
        panel: "#f6f7f7",
        // Dark mode colors
        "dark-bg": "#0a0a0a",
        "dark-surface": "#1a1a1a",
        "dark-muted": "#737373",
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Iowan Old Style"', "Georgia", "serif"],
        sans: ['"DM Sans Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        'display': ['4.5rem', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '300' }],
        'hero': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '300' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'medium': '0 4px 20px -2px rgba(0, 0, 0, 0.08), 0 12px 25px -5px rgba(0, 0, 0, 0.06)',
      },
    },
  },
  plugins: [],
};
