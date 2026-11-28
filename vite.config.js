import { defineConfig } from 'vite';

export default defineConfig({
  // relative paths so the build works on GitHub Pages under /head-bowling/
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // libraries in their own chunks: they rarely change and stay cached
        manualChunks: { three: ['three'], cannon: ['cannon'] }
      }
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 60000
  }
});
