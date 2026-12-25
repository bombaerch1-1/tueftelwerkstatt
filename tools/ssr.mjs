import { createServer } from 'vite';
/** Lädt TypeScript-Module des Projekts in Node (für Werkzeuge ohne Browser). */
export async function load(...paths) { const s = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }); const m = await Promise.all(paths.map((p) => s.ssrLoadModule(p))); await s.close(); return m; }
