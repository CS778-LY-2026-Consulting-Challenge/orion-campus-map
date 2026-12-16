import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // The API accepts changes only from its site's address (Site:Address,
      // http://localhost:5173 in development), also when the page was opened
      // on a phone at the laptop's address (npm run dev:phone).
      '/api': { target: 'http://localhost:5216', headers: { Origin: 'http://localhost:5173' } },
      // Google's sign-in reply (#325), at the return address registered for
      // localhost. Its redirect and session cookie come back to the browser.
      '^/signin-': { target: 'http://localhost:5216' },
    },
  },
})
