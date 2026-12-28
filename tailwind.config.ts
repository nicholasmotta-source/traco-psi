import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        script: ["var(--font-script)", "cursive"],
      },
      colors: {
        marfim: "#FAF7F2",
        areia: {
          DEFAULT: "#EFEAE0",
          soft: "#F5F1E9",
          border: "#E5DEC9",
        },
        petroleo: {
          50: "#F0F4F7",
          100: "#DCE5EB",
          200: "#B8CBD7",
          500: "#3C637C",
          600: "#29475A",
          700: "#1F3746",
        },
        salvia: {
          50: "#F2F6F4",
          100: "#E0EBE6",
          200: "#C2D6CD",
          500: "#6D8C7E",
          600: "#587467",
          700: "#465D53",
        },
        terracota: {
          50: "#FAF1ED",
          100: "#F2DDD3",
          200: "#E5BDA9",
          500: "#C97D60",
          600: "#B4674B",
          700: "#93523B",
        },
        // Aliases de compatibilidade para manter consistência
        brand: {
          50: "#F2F6F4",
          100: "#E0EBE6",
          200: "#C2D6CD",
          500: "#6D8C7E",
          600: "#29475A",
          700: "#1F3746",
        },
        warm: {
          50: "#FAF7F2",
          100: "#EFEAE0",
          200: "#E5DEC9",
          500: "#C97D60",
        },
      },
    },
  },
  plugins: [],
};

export default config;
