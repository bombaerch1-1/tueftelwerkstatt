let voice: SpeechSynthesisVoice | null = null;
export const speech = { enabled: true };
const syn = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
function load() {
  const v = syn()?.getVoices().filter((x) => x.lang.toLowerCase().startsWith('de')) ?? [];
  voice = v.find((x) => /premium|enhanced|erweitert/i.test(x.name + x.voiceURI)) ?? v.find((x) => /anna|petra|helena|google/i.test(x.name)) ?? v[0] ?? null;
}
try { load(); syn()?.addEventListener?.('voiceschanged', load); } catch { /* keine Sprachausgabe */ }
/** Spricht einen kurzen deutschen Satz; ein neuer Satz unterbricht den alten. */
export function say(text: string) {
  const s = syn(); if (!s || !speech.enabled || !text) return;
  try {
    s.cancel(); const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; if (voice) u.voice = voice; u.rate = 0.92; u.pitch = 1.12; s.speak(u);
  } catch { /* stumm weiter */ }
}
export function hush() { try { syn()?.cancel(); } catch { /* egal */ } }
