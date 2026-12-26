# Tüftelwerkstatt – Regeln für die Entwicklung

Tablet-App (iPad, PWA) für Kinder ab 5 **ohne Lesekenntnisse**, oft mit null Touchscreen-Erfahrung. Vite + TypeScript, ein Canvas, keine Bild-/Audiodateien. Einzige Laufzeit-Abhängigkeit: `planck` (Physik).

## Aufbau
- `src/core` – Bühne, Eingabe, Zeichenhelfer (`art.ts`), Klänge, Sprache, Speicher, `ui.ts` (Btn, Drag)
- `src/worlds/<id>/index.ts` – je eine Rätselwelt, `export default` vom Typ `World` (`core/types.ts`). Wird automatisch gefunden.
- `src/free/<id>/index.ts` – freies Bauen, `export default` vom Typ `FreeMode` (`registry.ts`)
- `src/scenes` – Start, Levelauswahl, Spielrahmen, Eltern
- `tests` – der Bot spielt **jedes** Level über `hint()`-Gesten durch

## Bedienregeln (nicht verhandelbar)
1. Bühne 1200×800 logische Einheiten, Hintergrund füllt `view` (kann größer sein).
2. Ecken gehören dem Rahmen: x<115,y<115 (Zurück) und x>985,y<115 (Neu, Hilfe). Spielfläche: x 40–1160, y 125–780. Den Zurück-Knopf zeichnet nur `App` (liegt über allem, klebt an der Bildschirmecke, auch mit zweitem Finger bedienbar); eine Szene liefert dafür nur `back()`. Keine eigenen Zurück-Knöpfe.
3. Tippziele mindestens 90 Einheiten groß, besser 110. Trefferflächen größer als die Zeichnung. Ziele rasten ab Radius 80 magnetisch ein.
4. Ziehen immer über `Drag` aus `ui.ts` (kann auch Antippen+Antippen). Nur ein Finger, kein Doppeltipp, kein Zeitdruck, kein Verlieren, kein Zurücksetzen des ganzen Fortschritts.
5. Fehler sind lustig oder neutral (`sfx.nope()`, Teil gleitet zurück), nie strafend. Jede Berührung reagiert sofort sichtbar + hörbar.
6. Kein Text im Bild. Ziffern nur, wenn Zählen Teil der Aufgabe ist. Aufgaben werden gesprochen (`intro`, kurze du-Sätze auf Deutsch) UND sind ohne Ton verständlich.
7. Nie nur über Farbe unterscheiden – immer zusätzlich Form/Muster.

## Technik
- `create()` darf kein DOM anfassen (läuft im Test in Node). Kein `Path2D`, kein `Math.random()` für Level-Aufbau (nur `rng(level.id)`), keine Date-Abhängigkeit in der Logik.
- `hint()` liefert immer den nächsten richtigen Zug **ab dem aktuellen Zustand**, auch wenn das Kind falsch gebaut hat. Bei Drag-Pfaden Start = aktuelle Position des Teils.
- Kein Level darf beim Start schon gelöst sein. Nach dem Lösen eine sichtbare Wirkung (Lampe leuchtet, Wasser fließt …), dann `ctx.win()` ca. 0,5–1,2 s später, genau einmal.
- Aufbau nach Stufe: Stufe 1 (ab 5) 1–3 Handgriffe; Stufe 2 (6–7) 3–6; Stufe 3 (ab 8) knifflig. Innerhalb der Stufe steigend, neue Elemente einzeln einführen.
- Zeichenstil: Blechspielzeug. Farben nur aus `C`, dunkler Umriss `C.ink` 4–6, runde Ecken, kleine Glanzlichter. Dinge bewegen sich, wenn sie funktionieren.
- Performance: 60 fps auf älteren iPads; keine Schatten-Filter (`shadowBlur`), keine großen Verläufe pro Partikel.

## Prüfen
`npx tsc --noEmit` · `WORLD=<id> npx vitest run tests/worlds.test.ts` · Bildschirmfoto: `npx vite --port 51xx &` dann `node tools/shot.mjs 51xx name=/l/<level-id>@600,400;w500` → `shots/name.png` ansehen.

## Maschinen-Physik
- Wasser ist eine Teilchen-Flüssigkeit (`src/machine/fluid.ts`): staut sich, fließt, treibt Räder, hebt Schwimmkörper. Becken, Wanne, Boot und Eimer nehmen Teilchen auf (`fluid.take`) und führen einen Füllstand.
- Gefäße laufen erst über, wenn der Spiegel am Rand steht (Test „Überlaufen erst am Rand“). Teilchenabstand ≈ 9,5 px; wer `H`, `DROP_A` oder `FLOW` ändert, muss alle Füllmengen und Wasser-Rätsel nachprüfen.
- Bau-Modelle (`src/worlds/build`): kein Klotz plus Kleinkram. Mindestens 5/7/7 Teile je Stufe, größter Flächenanteil begrenzt (`tests/build.test.ts`). Übersicht: `tools/gallery.html?t=3&a=0&n=6` im Dev-Server. Die Ablage zeigt höchstens 6/8/9 Teile, der Rest rückt nach.
- Ein Teil, das auf „etwas trifft mich“ reagiert, prüft `heavy(o)` oder `solid(o)`, nie `kind === 'ball'`. `tests/physics.test.ts` prüft die Matrix Gegenstand × Auslöser; neue Gegenstände dort eintragen.
- Strom: `links()` verbindet Teile in Reichweite automatisch, selbst gesteckte Kabel gehen vor. Schalter und Relais haben `pass`, Relais zusätzlich `ctl` (Steueranschluss).
- Nach Änderungen an der Physik `tests/machine.test.ts` laufen lassen und wacklige Level neu suchen (`tools/mine.mjs`, Salz mit `W` am Anfang = Wasser).
- Klänge: `src/core/synth.ts` rechnet Wellenformen (Einmal-Klänge `SHOTS`, Dauerklänge `LOOPS`), `src/core/sfx.ts` spielt sie. Dauerndes (Wasser, Motor, Wind, Feuer) nie als wiederholten Einmal-Klang, sondern je Bild `sfx.water()` usw. aufrufen; es blendet selbst aus. Unter 250 Hz hört man auf Tablets fast nichts. Anhören: `tools/sounds.html` im Dev-Server, prüfen: `tests/sfx.test.ts`.
