/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/renderer/**/*.{ts,tsx,html}"],
  theme: {
    extend: {
      colors: {
        panel: "#0b1220",
        panelLight: "#0f172a",
        accent: "#34d399"
      }
    }
  },
  plugins: []
};
