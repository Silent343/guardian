/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        ink:        "#0E1117",
        surface:    "#161B24",
        "surface-2":"#1E2530",
        line:       "#2A3340",
        signal:     "#34E1C4",
        "signal-dim":"#1B7F71",
        warn:       "#F6B24B",
        alert:      "#FF5470",
        "text-hi":  "#EAF0F6",
        "text-dim": "#93A0B4"
      },
      fontFamily: {
        display: ['"Space Grotesk"', "sans-serif"],
        body:    ['"IBM Plex Sans"', "sans-serif"],
        mono:    ['"IBM Plex Mono"', "monospace"]
      },
      boxShadow: {
        glow: "0 0 24px -4px rgba(52, 225, 196, 0.35)",
        "glow-alert": "0 0 24px -4px rgba(255, 84, 112, 0.4)"
      }
    }
  },
  plugins: []
};
