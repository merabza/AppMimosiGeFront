/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ლოკალურ ბექენდთან მუშაობა ერთი origin-ით (VITE_REACT_APP_API_URI=/api/v1 ფაილში .env.development.local):
// გარე ანგარიშით შესვლას ჰოსტის cookie სჭირდება. changeOrigin: false — ჰოსტი Vite-ის მისამართს ხედავს და
// პროვაიდერს სწორ დასაბრუნებელ მისამართს აძლევს
const toHost = { target: 'http://localhost:5070', changeOrigin: false }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': toHost,
      '/signin-google': toHost,
      '/signin-facebook': toHost,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
  },
})
