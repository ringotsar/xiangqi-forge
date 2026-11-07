/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        xiangqi: {
          board: '#e8c287',
          boardBorder: '#8c501e',
          boardLine: '#6b3a11',
          palace: '#7e4215',
          redPiece: '#c0262d',
          blackPiece: '#1e293b',
          woodDark: '#2a1a0f',
          woodLight: '#f4ede2',
        }
      },
    },
  },
  plugins: [],
}
