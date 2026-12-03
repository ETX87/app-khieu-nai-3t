/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "var(--brand-50)", 100: "var(--brand-100)", 200: "var(--brand-200)", 300: "var(--brand-300)",
          400: "var(--brand-400)", 500: "var(--brand-500)", 600: "var(--brand-600)", 700: "var(--brand-700)",
          800: "var(--brand-800)", 900: "var(--brand-900)",
        },
        ink: "var(--ink)",
        "ink-body": "var(--ink-body)",
        link: "var(--link)",
        "ink-soft": "var(--ink-soft)",
        "ink-faint": "var(--ink-faint)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        accent: "var(--accent)",
        "accent-dark": "var(--accent-dark)",
        "accent-soft": "var(--accent-soft)",
        "accent-ink": "var(--accent-ink)",
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        "field-bg": "var(--field-bg)",
        "field-border": "var(--field-border)",
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", '"SF Pro Text"', '"Inter"', '"Segoe UI"', "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.04), 0 6px 20px rgba(0,0,0,.05)",
        pop: "0 2px 6px rgba(0,0,0,.05), 0 18px 44px rgba(0,0,0,.10)",
        brand: "0 2px 8px rgba(91, 33, 219, 0.25)",
      },
      backgroundImage: {
        sidebar: "var(--sidebar-gradient)",
        hero: "linear-gradient(120deg, var(--brand-700) 0%, var(--brand-600) 45%, var(--brand-500) 100%)",
      },
    },
  },
  plugins: [],
};
