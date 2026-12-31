import { defineConfig } from 'vitest/config'
import * as path from 'path'
import vue from '@vitejs/plugin-vue'

// Separate from vite.config.js, which needs a .env file for the current mode.
export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    server: { deps: { inline: ['element-plus'] } },
  },
})
