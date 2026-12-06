import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ground: "var(--ground)",
        "ground-alt": "var(--ground-alt)",
        "ground-inverse": "var(--ground-inverse)",
        surface: "var(--surface)",
        hairline: "var(--hairline)",
        text: "var(--text)",
        "text-2": "var(--text-2)",
        "text-3": "var(--text-3)",
        "text-inverse": "var(--text-inverse)",
        accent: "var(--accent)",
        "accent-soft": "var(--ground-alt)",
        "pale-sky": "var(--surface)",
        action: "var(--action)",
        "action-label": "var(--action-label)",
        "status-error": "var(--status-error)",
        "status-error-tint": "var(--status-error-tint)",
        "status-warn": "var(--status-warn)",
        "status-warn-tint": "var(--status-warn-tint)",
        "status-ok": "var(--status-ok)",
        "status-ok-tint": "var(--status-ok-tint)",
      },
      fontFamily: {
        display: ["IBM Plex Sans", "system-ui", "sans-serif"],
        sans: ["IBM Plex Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        none: "0px",
        DEFAULT: "0px",
        sm: "0px",
        md: "0px",
        lg: "0px",
        xl: "0px",
        "2xl": "0px",
        full: "0px",
      },
    },
  },
  plugins: [],
};

export default config;
