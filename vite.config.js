import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use a relative base so the production build also opens from file:// or any sub-path host.
export default defineConfig({
  base: './',
  plugins: [react()],
});
