/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f0f4ff",
          100: "#dce8ff",
          200: "#bdd5ff",
          300: "#90b8ff",
          400: "#6090f8",
          500: "#4070f0",
          600: "#2a50e4",
          700: "#223cd1",
          800: "#2133aa",
          900: "#1f2f86",
        },
        dark: {
          900: "#0d0f14",
          800: "#13161f",
          700: "#1a1e2a",
          600: "#222636",
          500: "#2d3245",
          400: "#3d4460",
          300: "#5a6285",
        },
      },
    },
  },
  plugins: [],
};