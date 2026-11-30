# ATELIER · Regeln für Claude

**ATELIER ist ein eigenständiges Projekt und hat nichts mit Morphobia (Repo peekaboo) zu tun.** Keine Morphobia-Inhalte, Erinnerungen oder Dateien hier, und nichts von ATELIER in peekaboo.

Der Ersteller ist Anfänger und arbeitet auf Deutsch. Stand und nächster Schritt stehen in **PROJECT_STATUS.md** (immer zuerst lesen). Auftrag und Grundregeln: **MASTERPROMPT.md**.

## Grundregeln
- Echt statt Attrappe: keine Knöpfe ohne Funktion, keine erfundenen Scans, Preise, Duftnoten oder Wetterwerte.
- Empfehlungen nur aus vorhandenen, verfügbaren Teilen (`USABLE` in `src/lib/taxonomy.ts`). Kaufideen sichtbar als „Idee“.
- Gratis-Regel: keine Pflicht-Abos oder bezahlten APIs. Kostenpflichtiges nur opt-in.
- Privat: Daten nur lokal. **Keine persönlichen Daten ins Repo** (es ist für GitHub Pages öffentlich). Das persönliche Profil kommt per Startprofil-Code in die App.
- Texte in der App: Deutsch (Schweizer Schreibweise mit „ss“), kurze Sätze, keine Gedankenstriche. Neue Texte über `t()` in `src/lib/i18n.ts` übersetzbar halten.
- Jede Änderung: `npm test` und `npm run build` grün, dann PROJECT_STATUS.md und CHANGELOG.md pflegen, gezielt committen und pushen.

## Technik-Hinweise
- Vite 8 + React 19 + TypeScript, Tailwind v4 (Tokens in `src/styles.css`, Rollen statt Hex), Dexie 4, vite-plugin-pwa 2.
- Basis-Styles stehen in `@layer base`. Unlayered CSS würde Tailwind-Utilities überschreiben (Bug vom 30.11.: unsichtbarer Text auf dunklen Knöpfen).
- Dark Mode über die Klasse `.dark` (`@custom-variant dark`). Produktbilder immer auf `bg-photo` (hell), sonst verschwinden schwarze Teile.
- Hash-Routing (`#/today`), damit GitHub Pages ohne Server-Regeln funktioniert. `base: './'`.
- Engine ist rein funktional (`src/engine/*`), testbar ohne Browser. Tests nutzen `fake-indexeddb`.
- Barcode: `barcode-detector/ponyfill`, WASM liegt in `public/zxing_reader.wasm` (offline).
- OCR (Tesseract.js) und KI (Transformers.js von jsDelivr) werden nur bei Bedarf geladen.
- iOS: Home-Bildschirm-App und Safari haben getrennten Speicher. Daten immer in der installierten App erfassen.
