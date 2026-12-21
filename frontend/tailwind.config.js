/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paddy: {
          50: "#f1f8f4",
          100: "#dcefe3",
          200: "#bbe0ca",
          500: "#1e7a4f",
          600: "#16623f",
          700: "#124e33",
          900: "#0b2e1e",
        },
        harvest: {
          50: "#fff9ec",
          100: "#feefc7",
          400: "#f59e0b",
          500: "#d97706",
          600: "#b45309",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
