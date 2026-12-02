/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx,css}"],
  darkMode: "selector",
  safelist: [
    {
      pattern:
        /(bg|text|border)-(yellow|blue|green|red|purple|pink|indigo|teal|cyan|orange|lime|emerald|rose|gray|sky|amber|violet|fuchsia|stone|zinc)-500/,
      variants: ["hover"],
    },
  ],
  theme: {
    extend: {
      colors: {
        dark_bg_1: "#000000",
        dark_bg_2: "#000000",
        dark_bg_3: "#000000",
        dark_bg_4: "#000000",
        dark_bg_5: "#000000",
        dark_text_1: "#f1f3f3",
        light_text_1: "#2b2a2a",
        dark_scrollbar: "#1a1a1a",
        card_bg: "#fcfcfc",
      },
      boxShadow: {
        outer: "0px 0px 17px -13px rgba(0,0,0,0.75)",
      },
      fontFamily: {
        poppins: "Poppins",
      },
    },
  },
  plugins: [],
};
