/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sahulat: {
          green: "#0E7A5F",
          greenDark: "#0A5C48",
          blue: "#0E5F8A",
          ink: "#0B1B2B",
          cream: "#EEF6F1",
          mint: "#D7F0E4",
          sand: "#FBF7EF",
          gold: "#C08A2D",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 24px 60px -32px rgba(11, 27, 43, 0.28)",
        soft: "0 12px 32px -18px rgba(11, 27, 43, 0.22)",
        glow: "0 18px 40px -18px rgba(14, 122, 95, 0.45)",
        float: "0 30px 80px -40px rgba(11, 27, 43, 0.45)",
      },
      backgroundImage: {
        "mesh-green":
          "radial-gradient(at 12% 18%, rgba(215, 240, 228, 0.9) 0px, transparent 55%), radial-gradient(at 88% 8%, rgba(251, 247, 239, 0.95) 0px, transparent 45%), radial-gradient(at 70% 92%, rgba(14, 122, 95, 0.14) 0px, transparent 55%)",
        "brand-gradient": "linear-gradient(135deg, #0E7A5F 0%, #0A5C48 55%, #0B1B2B 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(14, 122, 95, 0.35)" },
          "70%": { boxShadow: "0 0 0 12px rgba(14, 122, 95, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(14, 122, 95, 0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) both",
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
        "pulse-ring": "pulse-ring 2.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};
