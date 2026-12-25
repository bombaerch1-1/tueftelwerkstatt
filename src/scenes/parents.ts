import { store } from '../core/store';
import { sfx } from '../core/sfx';
import { hush, speech } from '../core/speech';
import { worlds } from '../registry';
import { AVATAR_NAMES } from './avatars';

const LEARN: Record<string, string> = {
  touch: 'Tippen, Halten, Ziehen, Nachspuren – Feinmotorik am Touchscreen', build: 'Formen erkennen, Teile zuordnen, Fahrzeuge und Geräte kennenlernen',
  machine: 'Schwerkraft, Hebel, Kettenreaktionen, Ursache und Wirkung', water: 'Fließwege, räumliches Denken', power: 'Geschlossener Stromkreis, Schalter, Verbraucher',
  gears: 'Drehrichtung, Übersetzung, Kraftübertragung', light: 'Reflexion, Winkel, Farben mischen', robot: 'Abfolgen planen – erstes Programmieren',
};
/** Elternbereich als normales HTML (lesbar, barrierefrei). Öffnet nur nach 2 s Halten. */
let close: (() => void) | null = null;
/** Schließt den Elternbereich, falls offen. */
export const closeParents = () => { const f = close; f?.(); return !!f; };
export function openParents(onClose: () => void) {
  if (document.querySelector('.parents')) return;
  const el = document.createElement('div'); el.className = 'parents'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Elternbereich');
  const render = () => {
    const p = store.profile;
    el.innerHTML = `<div class="sheet"><header><button data-a="close" aria-label="Zurück zum Spiel">← Zurück</button><h1>Für Eltern</h1></header>
      <section class="row"><label><input type="checkbox" data-s="sound" ${store.data.sound ? 'checked' : ''}> Klänge</label><label><input type="checkbox" data-s="voice" ${store.data.voice ? 'checked' : ''}> Sprachansagen</label></section>
      <h2>Fortschritt${p ? ': ' + AVATAR_NAMES[p.avatar] : ''}</h2>
      <table>${worlds.map((w) => `<tr><th>${w.title}</th><td>${w.levels.filter((l) => store.isDone(l.id)).length} von ${w.levels.length}</td><td>${LEARN[w.id] ?? ''}</td></tr>`).join('')}</table>
      <h2>Altersstufe</h2><section class="row">${[1, 2, 3].map((k) => `<button data-t="${k}" class="${p?.tier === k ? 'on' : ''}">${['ab 5', 'ab 6–7', 'ab 8'][k - 1]}</button>`).join('')}</section>
      <h2>Profile</h2><section class="row">${store.data.profiles.map((q, i) => (q ? `<button data-d="${i}">${AVATAR_NAMES[i]} löschen</button>` : '')).join('')}</section>
      <p>Keine Werbung, keine Käufe, keine Links nach außen, keine Datenübertragung. Der Fortschritt liegt nur auf diesem Gerät.</p>
      <p>Tipps: Zum Home-Bildschirm hinzufügen, dann läuft die App im Vollbild und ohne Internet. Mit „Geführter Zugriff“ (Einstellungen → Bedienungshilfen) bleibt das Kind in der App.</p></div>`;
  };
  render();
  el.addEventListener('change', (e) => { const k = (e.target as HTMLElement).dataset.s as 'sound' | 'voice'; if (!k) return; const v = (e.target as HTMLInputElement).checked; store.set(k, v); if (k === 'sound') sfx.enabled = v; else { speech.enabled = v; if (!v) hush(); } });
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    if (b.dataset.a) closeParents(); else if (b.dataset.t) { store.setTier(+b.dataset.t as 1 | 2 | 3); render(); }
    else if (b.dataset.d) { if (b.dataset.sure) { store.remove(+b.dataset.d); render(); } else { b.dataset.sure = '1'; b.textContent = 'Wirklich löschen?'; } }
  });
  close = () => { close = null; el.remove(); onClose(); }; document.body.append(el);
}
