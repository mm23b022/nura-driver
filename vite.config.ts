import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:single` makes one self-contained HTML file (used for the shareable preview).
export default defineConfig(({ mode }) => ({
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
  define: {
    __SINGLE_FILE__: JSON.stringify(mode === 'single'),
  },
  build: mode === 'single' ? { assetsInlineLimit: 100_000_000, outDir: 'dist-single', chunkSizeWarningLimit: 2000 } : { chunkSizeWarningLimit: 2000 },
  server: { host: true },
}));
