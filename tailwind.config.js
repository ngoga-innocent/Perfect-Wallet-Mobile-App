/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.tsx",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: "#0B5D4A",
        secondary: "#0F766E",
        accent: "#C4A15A",
        background: {
          DEFAULT: "#F3F6F5",
          dark: "#0B1211",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          dark: "#121D1A",
        },
        card: {
          DEFAULT: "#FFFFFF",
          dark: "#182521",
        },
        input: {
          DEFAULT: "#F7FAF9",
          dark: "#15221E",
        },
        softGreen: {
          DEFAULT: "#E5F3ED",
          dark: "#17372C",
        },
        text: {
          DEFAULT: "#14211D",
          dark: "#F2F6F4",
        },
        textPrimary: {
          DEFAULT: "#14211D",
          dark: "#F2F6F4",
        },
        textHighlight: {
          DEFAULT: "#0B5D4A",
          dark: "#56CBA6",
        },
        textSecondary: {
          DEFAULT: "#52645E",
          dark: "#B4C4BE",
        },
        textMuted: {
          DEFAULT: "#64766F",
          dark: "#8FA39B",
        },
        textWhite: {
          DEFAULT: "#FFFFFF",
          dark: "#FFFFFF",
        },
        border: {
          DEFAULT: "#D9E3DF",
          dark: "#2A3B35",
        },
        orange: {
          DEFAULT: "#C2410C",
          dark: "#F59E0B",
        },
        lightOrange: {
          DEFAULT: "#F2B85B",
          dark: "#C2410C",
        },
        danger: {
          DEFAULT: "#DC2626",
          dark: "#F87171",
        },
        success: {
          DEFAULT: "#15803D",
          dark: "#4ADE80",
        },
      },
    },
  },
  plugins: [],
};
