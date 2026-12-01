# Projektstand ATELIER

**Stand 01.12.2026 · Version 0.6 · Phase 1 bis 3, Favoriten, 3D-Anprobe mit Live-Bewegung, echte Produktbilder**

## JETZT DRAN
1. Ersteller: https://lele04040.github.io/atelier/ in Safari öffnen, zum Home-Bildschirm hinzufügen, „Loslegen“, Standort freigeben, erste 15 Teile scannen, Feedback geben.
2. Claude: Feedback einarbeiten, dann Phase 4 (Push-Erinnerungen, Monatsbericht, Wäsche-Automatik).
3. Später mit dem Ersteller am PC: eigener Avatar in Blender (MPFB, Masse des Erstellers) als GLB, Laden im Anprobe-Tab; optional realistische KI-Anprobe lokal auf der Grafikkarte.

**Live:** https://lele04040.github.io/atelier/ (GitHub Pages, Deploy per Actions bei jedem Push auf `main`, live geprüft am 30.11.2026).

## Fertig
- [x] Masterprompt 2 mit Recherche und Skills
- [x] Phase 1: Design-System hell/dunkel, PWA, Navigation, Dexie-Datenbank, alle Kategorien, Fotos, Detail und Bearbeiten, Backup ZIP und AES-256, Wiederherstellen, CSV, App-Sperre PIN und Face ID, Demo-Garderobe, Startprofil-Code
- [x] Phase 2: Foto mit Freistellen und Farberkennung, Stapel-Import, Duplikaterkennung, Barcode und QR live (zxing-wasm, offline), Open Beauty Facts, Etikett-OCR, Namenssuche (Kataloge + OBF), Link- und Screenshot-Import, optionale KI (Freistellen, Kategorie)
- [x] Phase 3: Look-Engine mit 12 Kriterien, Wetter (Open-Meteo), Schmuckregeln, Duft und Sprühstösse, Deo-Verträglichkeit, Collagen und PNG-Export, Feedback und Lernen, Look des Tages, Look-Check mit Claude-Brücke, Chat-Stylist, Wochenplan
- [x] Favoriten: Lieblingslooks, Lieblingskombis (fliessen in die Vorschläge ein), Lieblingsteile, eigener Bereich, Herz in der Garderobe
- [x] Anprobe-Tab: 3D-Figur (Simulation) und Foto-Anprobe, lazy geladen (three.js 0.187)
- [x] Neue Ideen (täglich, nie getragene Kombinationen), Anzahl gleicher Teile, Produkterkennung per Claude-Brücke
- [x] Echte Bilder: Foto, Einfügen, Bild-Link, Shop-Link, automatische Suche (Open Beauty Facts) mit Bestätigung, Übersicht `/photos`. Live getestet: Dior Sauvage per Namenssuche, CeraVe per Barcode mit echtem Foto
- [x] Mitbewegen: Live-Körpererkennung über die Frontkamera (MediaPipe, lokal), Figur spiegelt die Bewegung. Mit echter Person noch vom Ersteller zu testen (Testumgebung hat nur eine Fake-Kamera)
- [x] Start mit einem Knopf: Stil-Profil vorbelegt, Standort per Tipp, Startprofil-Code optional per Zwischenablage
- [x] Vorgezogen aus Phase 4: Reisen mit Packliste, Entdecken und Wunschliste, Kalender, Statistik, Wäsche, Grooming-Routinen mit Wirkstoff-Konflikten

## Teststatus
`npm test`: 29 Tests grün (Engine, Regeln, Duft, Deo, Routinen, Reise, Parser, Backup). Playwright-Durchlauf auf iPhone-14-Grösse hell und dunkel ohne Konsolenfehler, Foto-Scan bis Speichern geprüft.

## Bekannte Grenzen
- Live-Wetter in der Entwicklungsumgebung teils durch das gemeinsame Open-Meteo-Tageslimit (429) begrenzt. In der App: Cache und manuelle Eingabe.
- Englisch nur teilweise übersetzt.
- Face ID als lokaler Passkey ist experimentell.
- KI-Modelle (Freistellen 45 MB, Kategorie 90 MB) auf älteren iPhones eventuell zu gross.
