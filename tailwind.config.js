/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#faf8f5",
        ink: "#2d2b29",
        muted: "#7a746b",
        line: "#e8e3da",
        heart: "#b8453c",
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Iowan Old Style"', "Georgia", "serif"],
        sans: ['"DM Sans Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
