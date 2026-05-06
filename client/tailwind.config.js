/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        minecraft: {
          grass: '#5C9E6F',
          'grass-dark': '#3D8B40',
          dirt: '#8B8B6F',
          'dirt-dark': '#5A5A45',
          wood: '#6B4423',
          'wood-dark': '#4A2F18',
          stone: '#7A7A7A',
          coal: '#3A3A3A',
          diamond: '#55FFFF',
          gold: '#FFD700',
          redstone: '#FF5555',
          emerald: '#55FF55'
        },
        dark: {
          bg: '#1A1A1A',
          card: '#2D2D2D',
          'card-hover': '#3D3D3D',
          border: '#404040'
        }
      },
      fontFamily: {
        'pixel': ['"Press Start 2P"', 'monospace'],
        'minecraft': ['"Press Start 2P"', 'monospace']
      },
      boxShadow: {
        'pixel': '4px 4px 0 #000',
        'pixel-sm': '2px 2px 0 #000',
        'pixel-lg': '6px 6px 0 #000',
        'pixel-hover': '6px 6px 0 #000'
      },
      animation: {
        'pulse-pixel': 'pixel-pulse 1s steps(2) infinite',
        'bounce-pixel': 'pixel-bounce 0.5s steps(2) infinite'
      },
      keyframes: {
        'pixel-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' }
        },
        'pixel-bounce': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' }
        }
      }
    },
  },
  plugins: [],
}
