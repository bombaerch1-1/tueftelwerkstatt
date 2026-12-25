import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
const single = !!process.env.SINGLE;
// Einzeldatei zum Einbetten: ohne Manifest, Icons und Offline-Speicher
const embed = {
  name: 'embed',
  transformIndexHtml: (h: string) => h.replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\n/g, '').replace(', viewport-fit=cover', '')
    .replace('</title>', '</title>\n<meta name="claude:search" content="Lernspiel für Tablets: Kinder ab 5 lösen Technik-Rätsel ohne Lesen. Zahnräder, Wasserrohre, Stromkreise, Spiegel, Roboter und Kettenreaktionen, dazu freies Bauen von Maschinen und Fahrzeugen. Bunter Blechspielzeug-Stil, Bedienung per Touch.">'),
};
export default defineConfig({
  base: './',
  publicDir: single ? false : 'public',
  plugins: single ? [embed, viteSingleFile()] : [],
  build: { target: 'es2020' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 120000 },
});
