import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/ibitiraquire-3d-viewer/', // Compatível tanto com localhost quanto com subpastas no github.io
});
