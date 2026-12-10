import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        lc: {
          bg: "#121212",
          topbar: "#141414",
          seasonbar: "#1c1c1c",
          card: "#1e1e1e",
          accent: "#3db4f2",
        },
      },
    },
  },
  plugins: [],
};

export default config;
