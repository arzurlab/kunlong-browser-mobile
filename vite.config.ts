import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const host = process.env.TAURI_DEV_HOST

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  build: {
    target: ['es2021', 'safari15'],
    minify: 'esbuild',
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 600
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'zustand',
      'lucide-react',
      '@tauri-apps/api/core',
      '@tauri-apps/api/event',
      '@tauri-apps/plugin-opener'
    ]
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421
        }
      : undefined,
    warmup: {
      clientFiles: ['./src/main.tsx', './src/App.tsx', './src/store/useMobileStore.ts']
    },
    watch: {
      ignored: [
        '**/src-tauri/**',
        '**/src-tauri/gen/**',
        '**/target/**',
        '**/crates/**',
        '**/dist/**',
        '**/.git/**'
      ]
    }
  }
})
