/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ferrari: {
          red: '#da291c',
          'red-active': '#b01e0a',
          'red-hover': '#9d2211',
          canvas: '#181818',
          elevated: '#303030',
          body: '#969696',
          muted: '#666666',
          'muted-soft': '#8f8f8f',
          'light-hairline': '#d2d2d2',
          'light-soft': '#f7f7f7',
          'light-strong': '#ebebeb',
          yellow: '#f6e500',
          info: '#4c98b9',
          success: '#03904a',
          warning: '#f13a2c',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        ferrari: '0 4px 8px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
}
