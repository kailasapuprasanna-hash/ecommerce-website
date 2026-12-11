import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { authMiddleware } from './auth-middleware.js'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react({ include: /\.[jt]sx?$/ }), authMiddleware()],
})
