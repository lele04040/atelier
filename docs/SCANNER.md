# Scanner

| Weg | Technik | Offline |
|---|---|---|
| Foto | Canvas-Resize 1600 px (entfernt EXIF/GPS), Freistellen per Hintergrund-Flutung in Lab (Toleranz 26), weiche Kante, Zuschnitt, k-means-Farben → benannte Palette, aHash für Duplikate | ja |
| Stapel | gleiche Pipeline für viele Dateien, Kategorie per Chip | ja |
| Barcode/QR | `barcode-detector` (zxing-wasm, MIT), WASM lokal, Live-Kamera alle 220 ms; QR-Links nie automatisch öffnen; GS1 Digital Link → GTIN | ja |
| Produktdaten | Open Beauty Facts `/api/v2/product/{code}.json`, Suche `/cgi/search.pl?…&action=process&json=1` | nein |
| Etikett | Tesseract.js (deu+eng), Parser für Marke, ml, Konzentration, Wirkstoffe, Materialmix, Grösse, Artikelnummer, Pflege, Preis | nach erstem Laden |
| Name | Kataloge (Parfüm, Pflege, Kleidung) + Open Beauty Facts | Kataloge ja |
| Link | URL-Slug → Händler, Marke, Name, Farbe, Kategorie. Shop-Seiten sind per CORS gesperrt | ja |
| Screenshot | OCR → Marke, Preis, Name | nach erstem Laden |
| Echte Bilder | `src/scan/images.ts`: Open Beauty Facts (Barcode, Volltext, Markenliste), microlink Link-Vorschau (og:image, 50 Abrufe/Tag gratis, manche Shops blockieren), wsrv.nl als CORS-Bild-Proxy, Zwischenablage (`navigator.clipboard.read`, Fallback Einsetzen-Feld). Nutzer bestätigt jeden automatischen Treffer | Bild danach lokal |
| KI (experimentell) | Transformers.js: RMBG-1.4 Freistellen, CLIP Kategorie, nur auf Knopfdruck | nach Download |

Erkannte Werte landen in `unconfirmed` und werden im Editor als „bitte prüfen“ markiert.
