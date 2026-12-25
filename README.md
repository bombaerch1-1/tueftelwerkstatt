# Tüftelwerkstatt

Technik-Rätsel und freies Basteln für Kinder ab 5 Jahren, ganz ohne Lesen. Für iPad und andere Tablets.

![App-Icon](public/icon-192.png)

## Was drin ist

| Welt | Level | Worum es geht |
|---|---|---|
| Erste Griffe | 40 | Tippen, Halten, Ziehen, Nachspuren, Kurbeln: Touchscreen lernen |
| Zusammenbauen | 54 | 54 Modelle vom Auto bis zum Kolbenmotor, die fertig gebaut lebendig werden |
| Verrückte Maschinen | 124 | Kettenreaktionen mit Kugeln, Wasser, Wind, Magneten und Strom (echte Physik) |
| Wasser-Rohre | 60 | Rohre drehen, Ventile, mehrere Ziele |
| Strom | 60 | Stromkreis schließen, Leiter und Nichtleiter, Schalter |
| Zahnräder | 60 | Drehrichtung, Größe, Riemen |
| Licht und Spiegel | 60 | Spiegel, Farben, Prisma |
| Roboter steuern | 60 | Erstes Programmieren mit Pfeilkarten und Schleifen |
| Freie Werkstatt | ∞ | Eigene Maschinen aus über 80 Bauteilen, Kabel selbst stecken (Schalter, Relais, Lichtschranke), zehn Werkbänke |
| Fahrzeuge erfinden | ∞ | Fahrzeug bauen und durch die Landschaft fahren |

Drei Stufen (ab 5, 6–7, ab 8), erkennbar am kleinen, mittleren und großen Roboter. Nichts ist gesperrt.

Gedacht für das Querformat. Im Hochformat läuft alles, aber kleiner; ein sich drehendes Tablet weist darauf hin.

## Für kleine Hände gemacht

- Aufgaben werden vorgelesen; eine Hand macht den nächsten Schritt vor (gelber Knopf)
- Große Ziele, Teile rasten von selbst ein; Ziehen **oder** Antippen und Ziel antippen
- Kein Zeitdruck, kein Verlieren, keine Werbung, keine Käufe, keine Links, keine Datenübertragung
- Elternbereich: Zahnrad auf der Startseite 2 Sekunden halten

## Auf das iPad bringen

Die App ist eine Web-App (PWA). `npm run build` erzeugt den Ordner `dist`, der auf jeden HTTPS-Webspace passt.

GitHub Pages: *Settings → Pages → Source: GitHub Actions*, dann *Actions → Veröffentlichen → Run workflow*. Bei privaten Repositories braucht das einen Bezahltarif, sonst das Repository öffentlich schalten.

Danach auf dem iPad in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Ab dem zweiten Start läuft sie ohne Internet. Tipp: *Geführter Zugriff* hält das Kind in der App.

## Entwickeln

```bash
npm install
npm run dev        # http://localhost:5173, Direktlink z.B. #/l/water-2-5
npm test           # Bot spielt jedes Level durch
npm run build
```

Qualitätssicherung: Ein Bot löst jedes Level nur mit den Gesten, die auch die Hilfe-Hand zeigt, zusätzlich ein Drittel davon mit absichtlich ungenauen Fingern. Bei den Maschinen wird außerdem geprüft, dass jedes Lösungsteil nötig ist und die Lösung kleine Abweichungen verträgt.

Neue Maschinen-Level: `node tools/mine.mjs 2 60 salz > a.json` erzeugt geprüfte Kandidaten, `tools/select.mjs` wählt die besten aus. Regeln für neue Inhalte stehen in [CLAUDE.md](CLAUDE.md).
