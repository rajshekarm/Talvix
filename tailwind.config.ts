import type { Config } from "tailwindcss"

export default {
  content: ["./popup.tsx", "./src/**/*.{ts,tsx,css}"],
  theme: {
    extend: {
      colors: {
        sand: "#f4efe6",
        ink: "#172033",
        ember: "#b9522c",
        dune: "#ddc9ab",
        moss: "#31473a"
      },
      boxShadow: {
        soft: "0 18px 40px rgba(23, 32, 51, 0.12)"
      }
    }
  },
  plugins: []
} satisfies Config

