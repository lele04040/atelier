# ATELIER · The Art of Personal Style · Masterprompt 2

**Stand 30.11.2026.** Neu geschrieben aus der Vorlage des Erstellers („Dream Life“-Chat, 37 Abschnitte, 8 Screenshots) und seiner Nachricht vom 30.11. Nach der Grundregel des Erstellers beruht dieser Prompt auf Recherche (Abschnitt R, mit Quellen und eigenen Live-Tests der Schnittstellen) und auf den passenden Skills (`apple-design`, `replica-design`, `dataviz`). Er ersetzt die Vorlage. Der Code lebt im eigenen Repo `lele04040/atelier`. Dies ist die öffentliche Fassung ohne persönliche Daten.

---

## 0 · Auftrag in einem Satz

Baue ATELIER: eine private, installierbare Web-App (PWA) im Quiet-Luxury-Look, die alles kennt, was der Ersteller für sein Erscheinungsbild besitzt (Kleidung, Schuhe, Schmuck, Uhren, Accessoires, Parfüms, Deos, Gesichts-, Haar- und Körperpflege), daraus jeden Tag den vollständigen Look vom Schuh bis zum Duft erstellt, ihn begründet bewertet („9,2 von 10, weil …“), das Wetter am eingegebenen Ort kennt, Reisen packt, neue Stile und sinnvolle Käufe zeigt und dabei keine laufenden Kosten verursacht.

## 1 · Grundregeln (gelten immer)

1. **Echt statt Attrappe.** Kein Knopf ohne Funktion, keine erfundenen Scans, Preise, Duftnoten oder Wetterwerte. Was experimentell ist, steht als „Experimentell“ dran.
2. **Nichts erfinden, was der Ersteller besitzt.** Empfehlungen nutzen nur vorhandene und verfügbare Teile. Kaufideen stehen sichtbar getrennt („Idee“, nie „dein“).
3. **Unsicher ist unsicher.** Automatisch erkannte Werte sind Vorschläge mit Quelle (Foto, Barcode, Etikett, Katalog, Hand) und Status (bestätigt oder nicht). Unbekannte Wasserfestigkeit gilt nie als bestätigt.
4. **Gratis-Regel.** Keine Pflicht-Abos, keine bezahlten APIs, keine Werbung, kein Konto nötig. Alles Kostenpflichtige ist aus und muss bewusst eingeschaltet werden.
5. **Privat zuerst.** Daten und Fotos bleiben auf dem Gerät (IndexedDB). Die Webseite selbst enthält keine persönlichen Daten. App-Sperre mit Code, optional Face ID. Keine Tracker, kein Analytics, `noindex`.
6. **Umzug mitdenken.** Neues Handy, neuer PC: vollständiges Backup mit Bildern, optional verschlüsselt, in iCloud Drive speicherbar, auf jedem Gerät wiederherstellbar. Regelmässige Backup-Erinnerung.
7. **Eigenes Design.** Referenzen (Screenshots aus dem Dream-Life-Chat, Luxus-Magazine, iOS) liefern Stimmung und Muster. Logos, Fotos, Texte und geschützte Designs fremder Apps werden nicht kopiert. Offene Schriften (OFL) und offene Icons (Lucide, ISC).
8. **Erklären statt nur entscheiden.** Jede Empfehlung sagt warum: Farben, Wetter, Anlass, Duft, Schmuckregeln.
9. **Gesundheit vorsichtig.** Pflege-Routinen folgen Herstellerhinweisen. Keine medizinischen Versprechen, Patch-Test-Hinweis bei Neuem.
10. **Arbeitsweise.** Erst Masterprompt, dann bauen, testen, dokumentieren, committen, pushen. Jede Phase hinterlässt einen lauffähigen Stand. Fragen nur bei Kosten, Veröffentlichung, Löschung, Sicherheit, fremden Konten.

## 2 · Persönliches Profil

Das persönliche Profil (Masse, Stile, Farben, Schmuckregeln, Wohnort) liegt bewusst nicht in diesem öffentlichen Repo. Es kommt als „Startprofil-Code“ in die App (Onboarding oder Einstellungen → Daten) und lebt danach nur lokal auf dem Gerät.

## 3 · Plattform und Architektur (entschieden)

| Thema | Entscheidung | Grund |
|---|---|---|
| Form | PWA, Hosting GitHub Pages | gratis, HTTPS (Kamera braucht es), kein Server |
| Framework | Vite + React + TypeScript (statt Next.js) | reine statische App, kein Server-Rendering nötig, schneller Build |
| Styling | Tailwind CSS v4 + eigene Design-Tokens, eigene Komponenten | massgeschneiderter Luxus-Look, weniger Abhängigkeiten als shadcn |
| Daten | IndexedDB über Dexie 4, Bilder als Blobs | offline, gross genug für Fotos, Migrationen eingebaut |
| Routing | Hash-Routing (`#/today`) | funktioniert auf GitHub Pages ohne Server-Regeln |
| Offline | Service Worker (vite-plugin-pwa 2), CDN-Modelle werden nach erster Nutzung gecacht | Kernfunktionen ohne Netz |
| Schriften | Cormorant Garamond (Serif, Titel) + Jost (UI, Wortmarke), lokal gebündelt, OFL | Editorial-Look, offline |
| Barcode/QR | `barcode-detector` 3 (zxing-wasm, MIT), WASM selbst gehostet | Safari hat keinen nativen BarcodeDetector |
| OCR | Tesseract.js 7 (Apache-2.0), lädt erst bei Bedarf | Etiketten, Screenshots, Flakons |
| Freistellen | Stufe 1 eigener Algorithmus (Hintergrund-Flutung, sofort, offline). Stufe 2 KI-Modell über Transformers.js, nur auf Knopfdruck | iPhone-Speicher schonen, keine Pflicht-Downloads |
| Wetter | Open-Meteo (Vorhersage 16 Tage, Geocoding, Archiv für spätere Reisen) | gratis ohne Schlüssel, CORS offen |
| Produktdaten | Open Beauty Facts (Barcode, Namenssuche, Marke) + eingebaute Kataloge (Parfüms, The Ordinary, Pflege, Kleidungs-Klassiker) | freie Daten, plus kuratiertes Wissen wo Datenbanken lückenhaft sind |
| KI-Chat | Stufe 1 regelbasierter Stylist (offline). Stufe 3 „Claude-Brücke“: App baut den perfekten Text mit Inventar, der Ersteller fügt ihn mit Foto in seine Claude-App ein | nutzt das vorhandene Claude-Abo, keine API-Kosten |

## 4 · Module (alle Phasen, Pflicht bis Phase 3 sofort)

**Navigation unten:** Today · Wardrobe · Scan (Mitte) · Stylist · Profil. Über „Profil“ das Studio-Raster: Fragrance Studio, Grooming, Outfit Studio, Kalender, Reisen, Entdecken (Stile, Lücken, Wunschliste), Statistik, Wäsche, Einstellungen, Anleitung.

### 4.1 Today
Wetter am Standardort (jetzt, Tageshoch und -tief, Regen, Wind, UV) · Anlass-Wahl · **Look des Tages** als Collage aus echten Fotos (oder eleganten Silhouetten in der richtigen Farbe, solange Fotos fehlen) · Note x,x/10 mit Begründung · Kreuzkette sichtbar oder darunter · linkes Handgelenk Uhr oder Armband · Parfüm mit Sprühstössen und Stellen · passendes Deo · Haar- und Pflegehinweis (Sea Salt Spray bei Luftfeuchte, SPF ab UV 3) · 3 Alternativen (Sicher, Elegant, Mutig) · jedes Teil einzeln tauschbar · „Getragen“ und Feedback · geplanter Look aus dem Kalender · Backup-Erinnerung.

### 4.2 Wardrobe
Alle Kategorien der Vorlage (Oberteile, Hemden, Strick, Hosen, Jacken und Mäntel, Schuhe, Schmuck, Uhren, Accessoires, Duft, Deo, Gesicht, Haare, Styling, Körper) mit Unterkategorien und freien Tags · Suche, Filter (Farbe, Status, Saison, Favorit), Sortierung (neu, oft, selten, Preis) · Raster und Liste · Status (verfügbar, getragen, Wäsche, Reinigung, verliehen, auf Reisen, Reparatur, leer, fast leer, archiviert, verkauft, Wunschliste) · Detailseite mit allen Feldern je Kategorie (Schmuck: Material, Breite, Länge, Wasser, Dusche, Salzwasser, Bedeutung · Uhr: Form, Grösse, Zifferblatt, Band, Wasserdichte · Parfüm: Konzentration, Familie, Kopf/Herz/Basis, Restmenge, Haltbarkeit, Projektion · Deo: Typ, Duftneutral, Antitranspirant · Pflege: Wirkstoffe, Morgen/Abend, Häufigkeit) · Kosten pro Tragen.

### 4.3 Scan (ein Ort für alles)
1. **Foto aufnehmen / hochladen** (auch mehrere): verkleinern, GPS und Metadaten entfernen, freistellen, Hauptfarben messen, Kategorie vorschlagen, Duplikat prüfen.
2. **Barcode und QR live** über die Kamera: Open Beauty Facts für Pflege, Deo, Parfüm. QR-Links werden angezeigt, nie automatisch geöffnet. GS1-Digital-Link-QR liefert die Artikelnummer.
3. **Etikett lesen (OCR):** Marke, Name, ml, Konzentration (EdT, EdP …), Prozent-Wirkstoffe („Niacinamide 10%“), Materialmix, Artikelnummer.
4. **Namen suchen:** eingebaute Kataloge (rund 60 Herrendüfte mit Duftnoten, The-Ordinary-Sortiment mit Wirkstoffen und Morgen/Abend, Pflege-Klassiker, Kleidungs-Ikonen wie Air Force 1 oder McQueen Oversized) plus Live-Suche in Open Beauty Facts.
5. **Shop-Link einfügen:** Marke, Name, Farbe und Händler aus dem Link lesen. Shops blockieren das direkte Auslesen im Browser, darum zusätzlich **Screenshot-Import** per OCR.
6. **Stapel-Import:** viele Fotos, eine Prüfliste, Kategorie per Tipp, „Alle speichern“.
7. **Experimentell:** KI-Freistellen und KI-Kategorie (Transformers.js) nach einmaligem Download.

### 4.4 Stylist
Generator (Anlass, Stil, Wetter-Preset wie Brasilien oder Regen, Mut-Regler, fixierte Teile) · 33 Modi der Vorlage, getrennt in Anlass, Stil und Wetter-Preset, eigene Anlässe möglich · Chat mit regelbasiertem Stylisten für alle Beispielfragen der Vorlage · **Look-Check**: Foto von sich, getragene Teile wählen, Anlass (Date, Casual, Business, Event …) → Note mit Begründung, Wirkung, Verbesserung, dazu „Mit Foto in Claude prüfen“ · Woche planen (7 Outfits mit Vorhersage).

### 4.5 Fragrance Studio
Sammlung als Flakon-Raster · Duft des Tages mit Grund und Sprühstössen · Rotation (zuletzt getragen) · Deo-Kompatibilität je Duft · Duftfamilien-Abdeckung und Lücken · Duftkalender · Restmenge und Nachkauf · Kosten pro Tragen · Ideen zum Testen aus dem Katalog mit Shop-Links.

### 4.6 Grooming
Produkte nach Bereich · Routinen automatisch aus den eigenen Produkten (Morgen, Abend, vor dem Date, vor der Arbeit, Event, Reise) in richtiger Reihenfolge (Reinigung → Toner/Säure → wässrige Seren → Creme → Öl → SPF nur morgens) · Wirkstoff-Konflikte (Retinoide nicht mit direkten Säuren am selben Abend, Vitamin C nicht mit Niacinamid in derselben Routine laut The Ordinary, Kupferpeptide getrennt von Säuren, Vitamin C und Retinoiden) · Restmengen und Nachkauf · Haarstyling für den natürlichen Mittelscheitel je nach Luftfeuchte.

### 4.7 Reisen
Ziel per Name (Geocoding) · Daten · Aktivitäten (Strand, Familie, Restaurant, Date, Gym, Business, Nightlife, Sightseeing) · Gepäck · Waschmöglichkeit → Wetter (Vorhersage bis 16 Tage, sonst Mittel der gleichen Tage aus den letzten Jahren) · Packliste aus der eigenen Garderobe (Capsule mit maximaler Kombinierbarkeit) · Tages-Outfits · 1 bis 2 Düfte, Deo, Pflege in Reisegrösse · Flüssigkeitsregel (Zürich seit 26.06.2026 bis 2 l an CT-Scannern, sonst 100 ml) · Abhakliste.

### 4.8 Entdecken und Shopping
Stil-Lücken (welches fehlende Basic die meisten neuen Kombinationen bringt) · neue Stilrichtungen mit Formeln, was davon schon im Schrank ist und was fehlt · Inspiration (Pinterest-, Instagram-Suche) · **Wo kaufen** (Suchlinks zu Galaxus, Zalando, COS, Arket, Massimo Dutti, Uniqlo, Mr Porter, Mytheresa, Notino, Douglas, Globus, The Ordinary, Google Shopping) ohne erfundene Preise · Duplikate („du hast schon 3 schwarze Basic-Shirts“) · Wunschliste mit Priorität und „x neue Kombinationen“ · Budget.

### 4.9 Kalender, Statistik, Wäsche, Outfit Studio
Kalender mit getragenen und geplanten Looks, Parfüm-Verlauf, Woche planen · Statistik (Anzahl je Kategorie, Wert nach Kategorie und Währung CHF/EUR/USD/BRL, meist und nie getragen, Farben, Stile, Düfte, Kosten pro Tragen, Ausgaben je Monat, Schätzungen markiert) · Wäsche (Wäschekorb, Reinigung, Reparatur, zurück in den Schrank) · Outfit Studio (gespeicherte Looks, Layouts Editorial, Flat Lay, Raster, Moodboard, Magazin, Capsule, frei verschiebbar, PNG-Export, teilen, duplizieren).

### 4.10 Profil, Sicherheit, Daten
Profil und Regeln bearbeiten · gelernte Vorlieben sichtbar und einzeln zurücksetzbar · App-Sperre (PIN mit PBKDF2, optional Face ID über Passkey, experimentell) · Backup ZIP mit Bildern, optional AES-256-verschlüsselt · Wiederherstellen (ersetzen oder zusammenführen) · CSV-Export · dauerhaften Speicher anfordern · Demo-Garderobe zum Ausprobieren, sichtbar markiert, mit einem Tipp entfernbar · Alles löschen · Hell/Dunkel/System · Deutsch/Englisch · °C/°F · Währung.

## 5 · Stil-Engine (verbindliche Regeln)

**Look-Aufbau:** Basis-Oberteil · optional Mittelschicht (Strick, Overshirt, Cardigan, Weste) · optional Jacke (inkl. Blazer) · optional Mantel · Hose · Schuhe · Gürtel · Schal · Kopf · Brille · Tasche · Kette · linkes Handgelenk · Parfüm · Deo · Styling.

**Wärme statt Kalender:** Gefühlte Temperatur aus Open-Meteo, Tag gewichtet (65 % Hoch, 35 % Tief, abends umgekehrt). Ziel-Wärme Oberkörper = 1 + (24 − T) × 0,28, begrenzt 1 bis 8,5. Jedes Teil hat Wärmepunkte (T-Shirt 1, Strick 2, Lederjacke 2,5, Wollmantel 4, Daunen 5,5). Harte Sperren: Wollmantel über 18 °C, Daunen über 12 °C, Shorts unter 16 °C, Sandalen unter 18 °C, Wildleder bei Regen. Regen bevorzugt Leder, Boots, Trench.

**Formalität 1 bis 5** je Unterkategorie und Anlass. High-Low (Anzugshose mit weissen Ledersneakers) ist bei Smart Casual, Modern Old Money und Date ausdrücklich erwünscht.

**Farben:** benannte Palette mit Neutralen, Quasi-Neutralen (Navy, Beige, Camel, Braun, Denim) und Akzenten. Bonus für Monochrom, Ton-in-Ton, klassische Paare (Navy/Beige, Schwarz/Weiss, Braun/Creme, Oliv/Beige). Abzug ab zwei Akzenten, bei Navy/Schwarz leicht. Modi All Black, Black and White, Monochrome erzwingen ihre Palette.

**Schmuck:** Kette immer, sichtbar zu T-Shirt, Henley, offenem Hemd, Polo · darunter zu Rollkragen, Mock Neck, Krawatte, Gala · Salzwasser und Pool nur bei bestätigter Beständigkeit. Linkes Handgelenk: Uhr bei Büro, Banking, Business, Hochzeit, Gala · Armband bei Freizeit, Streetwear, Café · Date und Restaurant je nach Formalität · Gym und Strand nichts oder Sportuhr. Metall passend zum Silber.

**Note (0 bis 100, angezeigt als x,x/10):** Farbharmonie 16 % · Anlass 14 % · Wetter 14 % · Stil 12 % · Eleganz 8 % · Silhouette 7 % · Accessoires 7 % · Material 6 % · Parfüm 5 % · Vorlieben 5 % · Deo 3 % · Vielseitigkeit 3 %. Fehlt Parfüm oder Deo, wird neu gewichtet. Ausgabe: warum es funktioniert, was harmoniert, welche Wirkung, was besser ginge, Alternativen. Immer als subjektive Stilbewertung gekennzeichnet.

**Abwechslung:** gestern getragen −12, letzte 3 Tage −6 (Kette und Schuhe weniger), Varianten unterscheiden sich in mindestens zwei Teilen. Seed pro Tag, damit der Look des Tages stabil bleibt, bis „Neu mischen“.

**Lernen:** Feedback (gefällt, gefällt nicht, zu warm, zu kalt, zu formell, zu sportlich, zu auffällig, zu langweilig, Farben, Duft zu stark oder schwach, Schmuck) verschiebt Wärme, Formalität je Anlass, Sprühstösse, Farbpaare und Teile. Alles sichtbar und zurücksetzbar. Mut-Regler gegen Filterblase.

## 6 · Duft-Engine

Intensität aus Konzentration (EdC 1, EdT 2, EdP 3, Parfum 3,5, Extrait 4), überschrieben durch eigene Projektion. Charakter aus Duftfamilie und Noten: frisch, zitrisch, aquatisch, grün → Hitze · holzig, aromatisch → ganzjährig · süss, Gourmand, Amber, Leder, Rauch, Oud, würzig → Kälte und Abend. Kontext: Temperatur, Luftfeuchte, Tageszeit, Anlass (Büro dezent, Date charaktervoll, Gym keiner oder sehr leicht, formell kontrolliert), Material (Wolle, Kaschmir, Leder → warm-holzig · Leinen → zitrisch), gewünschte Wirkung, Rotation. **Sprühstösse:** EdC 4, EdT 3, EdP 2, Parfum und Extrait 1, minus 1 für Büro, Hitze über 26 °C bei schweren Düften und starke eigene Projektion, plus 1 draussen in Kälte, Bereich 1 bis 5. Wirkungen sind subjektive Stilassoziationen.

**Deo:** Deodorant, Antitranspirant und Body Spray sind verschiedene Dinge. Duftneutral passt immer (100). Gleiche Duftlinie (Bleu de Chanel Stick + EdP) 100. Ähnliche Familie 85. Verträglich verschieden 70. Gegensätzlich (Gourmand gegen Aquatisch) 35. Zwei starke Düfte 20. Gym und Hitze bevorzugen Antitranspirant.

## 7 · Datenmodell (Dexie, Version 1)

`items` (alle Produkte, `group`, `sub`, Farben, Status, Formalität, Wärme, Fit, Material, Preis, Bilder-IDs, `details` je Kategorie, `source` und `confirmed` je Feld, `demo`) · `images` (Blob, Art original/cutout/thumb) · `outfits` (Slots, Anlass, Note, Layout) · `wear` (Tagebuch) · `plans` (Kalender) · `feedback` · `locations` · `trips` · `routines` · `settings` (Profil, gelernte Werte, Sperre, Cache, Wetter-Cache). Export-Schema mit Versionsnummer und Migrationen.

## R · Recherche (Stand 30.11.2026)

| Frage | Ergebnis | Quelle |
|---|---|---|
| Open-Meteo frei und browsertauglich? | Ja, nicht-kommerziell frei, kein Schlüssel, `Access-Control-Allow-Origin: *` (eigener Test). Vorhersage bis 16 Tage, Geocoding und Archiv (`relative_humidity_2m_mean` live geprüft). Gemeinsames Tageslimit kann 429 liefern, darum Cache und manuelle Eingabe | open-meteo.com/en/terms, eigener Test |
| Open Beauty Facts | Barcode `/api/v2/product/{code}.json` und Namenssuche `/cgi/search.pl?…&action=process&json=1` funktionieren mit CORS `*` (eigener Test). The Ordinary nur 13 Einträge, darum eigener Katalog. Limits 100 Abrufe/min, Suche 10/min | openfoodfacts.github.io/openfoodfacts-server/api |
| Barcode auf dem iPhone | Safari hat BarcodeDetector nur hinter Flag (iOS 17 bis 27). Polyfill `barcode-detector` (MIT, zxing-wasm), WASM selbst hostbar | caniuse.com/mdn-api_barcodedetector_barcodedetector, github.com/Sec-ant/barcode-detector |
| OCR | Tesseract.js, Apache-2.0, Pfade selbst setzbar | github.com/naptha/tesseract.js |
| Freistellen | @imgly/background-removal ist AGPL-3.0, RMBG-1.4 hat eigene nicht-kommerzielle Lizenz. Darum Stufe 1 eigener Algorithmus, KI nur optional | unpkg.com/@imgly/background-removal, huggingface.co/briaai/RMBG-1.4 |
| iPhone-Speicher | Home-Bildschirm-Apps sind von Safaris 7-Tage-Löschung ausgenommen und haben eigenen Speicher. `navigator.storage.persist()` wird heuristisch gewährt. Darum: App zuerst zum Home-Bildschirm, dann Daten erfassen, regelmässig Backup | webkit.org/blog/14403/updates-to-storage-policy |
| GitHub Pages | Bei GitHub Free nur für öffentliche Repos. Daten liegen nie im Repo | docs.github.com/en/pages |
| The Ordinary | Vitamin C und Niacinamid nicht in derselben Routine, abwechseln (Niacinamid morgens, Vitamin C abends als ihr Beispiel). Weitere Konflikte nach Herstellerhinweis | theordinary.com/en-ch/blog/mastering-skincare-routine-guide.html |
| Flüssigkeiten | Zürich: seit 26.06.2026 bis 2 l an den neuen CT-Scannern im Hauptgebäude, Transfer und andere Kontrollen weiter 100 ml. Andere Flughäfen unbestätigt, darum 100 ml als sichere Regel | bazl.admin.ch/en/liquids |

**Skills:** `apple-design` (Reaktion beim Drücken, Federbewegungen ohne Überschwingen, durchscheinende Navigation, Textgrössen-Tracking, reduzierte Bewegung), `replica-design` (Farbrollen statt Hex, Tokens, Kontrast AA geprüft, offene Icons und Schriften, eigene Texte), `dataviz` (Statistik: eine Farbe pro Bedeutung, direkte Beschriftung).

## 8 · Ehrliche Grenzen

| Funktion | Gratis machbar |
|---|---|
| Kleiderschrank, Fotos, Barcode, QR, Etikett, Outfits, Duft, Deo, Pflege, Wetter, Reisen, Kalender, Statistik | Ja |
| Freistellen | Ja. Einfarbiger Hintergrund sofort, schwierige Fotos mit dem optionalen KI-Modell |
| Exakte Produkterkennung jedes Kleidungsstücks weltweit | Eingeschränkt, es gibt keine freie Datenbank für Mode |
| Shop-Seiten automatisch auslesen | Eingeschränkt, Browser-Sperre (CORS). Ersatz Link-Analyse und Screenshot-OCR |
| Foto von sich bewerten lassen | Regelbasiert ja, mit echter Bild-KI über die Claude-Brücke im eigenen Abo |
| Automatische Synchronisation zwischen Geräten | Bedingt, Backup-Datei über iCloud Drive |
| Virtuelle Anprobe | Nicht in Phase 1 bis 3, später nur als markierte Simulation |

## 9 · Phasen und Abnahme

- **Phase 1 Fundament:** Design-System, PWA, Navigation, Datenbank, alle Kategorien, Fotos, Detailseiten, Backup und Import, Sperre. Abnahme: auf dem iPhone installierbar, Teil anlegen, Foto, Neustart, Daten noch da, Backup zurückspielen.
- **Phase 2 Scanner:** Kamera, Barcode, QR, OCR, Freistellen, Farben, Stapel, Duplikate, Namenssuche, Link und Screenshot. Abnahme: Pflegeprodukt per Barcode, Parfüm per Name, Shirt per Foto mit Farbe.
- **Phase 3 Stil-Intelligenz:** Generator, Farben, Profil, Wetter, Schmuck, Duft, Deo, Collagen, Feedback, Look des Tages, Look-Check, Chat, dazu Reisen und Entdecken (Wunsch des Erstellers). Abnahme: Look des Tages mit Note und Begründung, kein erfundenes Teil, eine Reise in die Hitze packt Sommerkleidung.
- **Phase 4 Lifestyle:** Kalender, Statistik, Wäsche, Wunschliste und Budget ausbauen, Push-Erinnerungen (iOS 16.4+ nur als Home-Bildschirm-App).
- **Phase 5 KI:** Ollama auf dem PC, optionaler eigener API-Schlüssel, bessere Erkennung, Stil-Evolution, Monatsbericht, virtuelle Anprobe als Simulation.

## 10 · Tests

Vitest für Engine und Daten: keine erfundenen Teile, leere Garderobe, nur verfügbare Teile, Hitze ohne Mantel, Regel Uhr oder Armband, Kette immer, Sprühstösse, Deo-Verträglichkeit, Routinen-Konflikte, Backup verschlüsselt hin und zurück, fehlendes Wetter. Playwright auf iPhone-Grösse: Start, Demo laden, Look des Tages, Teil anlegen, Backup. Screenshots hell und dunkel ansehen.

## 11 · Dokumentation im Repo

README, CLAUDE, ARCHITECTURE, ROADMAP, FEATURES, CHANGELOG, DATA_MODEL, TESTING, PROJECT_STATUS (Master für den Stand), DESIGN_SYSTEM, STYLE_ENGINE, FRAGRANCE_ENGINE, SCANNER, PRIVACY, COSTS, ANLEITUNG (für der Ersteller, Deutsch, Schritt für Schritt).
