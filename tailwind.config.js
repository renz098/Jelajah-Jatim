/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        malam: "#1B1E2E",
        senja: "#252940",
        krem: "#F7F1E3",
        neon: "#FF8A3D",
        tosca: "#2EC4B6",
        cabai: "#E63946",
        madu: "#F4C95D",
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
        display: ["'Space Grotesk'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
