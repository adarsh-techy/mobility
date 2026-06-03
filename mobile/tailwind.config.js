/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary:       "#1a3a6b",
        "primary-mid": "#2a5298",
        "primary-bg":  "#e6f0fa",
        "primary-dark":"#0f2243",
      },
    },
  },
  plugins: [],
};
