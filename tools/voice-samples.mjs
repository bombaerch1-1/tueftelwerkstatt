// Hörproben mit Google Text-to-Speech: node tools/voice-samples.mjs [zielordner]
// Der Schlüssel kommt aus der Umgebung (Netzwerk-Geheimnis im Header X-Goog-Api-Key oder Variable GOOGLE_TTS_KEY), nie aus dem Repository.
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const out = process.argv[2] ?? 'voice-samples'; mkdirSync(out, { recursive: true });
const VOICES = ['Leda', 'Aoede', 'Puck', 'Achird'];
const TEXTS = ['Hallo! Ich bin Tüftel!', 'Bau den Bagger zusammen!', 'Lass die Rakete starten!', 'Fast! Probier es noch mal.', 'Wow, das läuft! Du bist ein echter Tüftler!'];
const key = process.env.GOOGLE_TTS_KEY;
for (const v of VOICES) for (const [i, text] of TEXTS.entries()) {
  const body = JSON.stringify({ input: { text }, voice: { languageCode: 'de-DE', name: `de-DE-Chirp3-HD-${v}` }, audioConfig: { audioEncoding: 'MP3' } });
  // curl nutzt den Proxy der Umgebung; der Schlüssel geht über stdin, damit er nicht in der Prozessliste steht
  const cfg = `url = "https://texttospeech.googleapis.com/v1/text:synthesize"\nheader = "Content-Type: application/json"\n${key ? `header = "X-Goog-Api-Key: ${key}"\n` : ''}data = ${JSON.stringify(body)}\n`;
  const r = JSON.parse(execFileSync('curl', ['-sS', '-m', '30', '-K', '-'], { input: cfg, encoding: 'utf8' }));
  if (!r.audioContent) { console.error(`${v}: ${r.error?.code} ${r.error?.message}`); process.exit(1); }
  writeFileSync(`${out}/${v}-${i + 1}.mp3`, Buffer.from(r.audioContent, 'base64')); console.log(`${v}-${i + 1}.mp3`);
}
