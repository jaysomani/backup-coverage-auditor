import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev server port must match the registered OAuth2 redirect URL exactly.
// Deliberately different from the other tools in this series (3000, 3001,
// 3002) so all four can run side by side without a port clash.
export default defineConfig({
  plugins: [react()],
  server: { port: 3003, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
