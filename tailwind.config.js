export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--primary)",
        accent: "var(--accent)",
        surface: "var(--surface)",
        ink: "var(--ink)",
      },
      fontFamily: { sans: ["Plus Jakarta Sans", "sans-serif"] },
      fontWeight: { bold: "600" },
    },
  },
  plugins: [],
};
