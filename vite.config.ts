import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
const single = !!process.env.SINGLE;
export default defineConfig({
  base: './',
  publicDir: single ? false : 'public',
  plugins: single ? [viteSingleFile()] : [],
  build: { target: 'es2020' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 120000 },
});
