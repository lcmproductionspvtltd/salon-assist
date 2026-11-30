import { defineConfig } from 'vite';

// No plugins: Vite's built-in esbuild handles JSX with React's automatic runtime.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  server: { port: 5173 },
  build: { assetsInlineLimit: 0 },
});
