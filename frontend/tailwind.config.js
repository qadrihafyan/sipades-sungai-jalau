/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        river: { 50: "#EEF5F4", 100: "#D6E7E5", 300: "#8DBFBB", 500: "#2A7F86", 600: "#1F6B73", 700: "#165A62", 800: "#0F4752", 900: "#0A333B" },
        gold: { 100: "#F8EBCB", 400: "#E2B04A", 500: "#D9A441", 600: "#B98524" },
        ink: { 900: "#14232A", 700: "#31444D", 500: "#5C6E77", 300: "#9AA9B0", 200: "#C9D3D7", 100: "#E4EAEC" },
        paper: "#F1F5F4",
      },
      fontFamily: {
        display: ['"Bitter"', "Georgia", "serif"],
        sans: ['"Public Sans"', "system-ui", "Segoe UI", "sans-serif"],
      },
      boxShadow: { card: "0 1px 0 rgba(20,35,42,.06), 0 8px 24px -12px rgba(20,35,42,.18)" },
    },
  },
  plugins: [],
};
