# Changelog

## 0.6.0 · 01.12.2026
- **Neue Ideen von ATELIER** auf Heute: probiert selbst Kombinationen und zeigt täglich Looks, die noch nie getragen oder gespeichert wurden.
- **Anzahl gleicher Teile** (z. B. 5× weisses Slim-Fit-Shirt in M), Badge in der Garderobe, Zählung in Statistik.
- **Mit Claude erkennen** im Bild-Feld (Produkt auf Foto benennen lassen), Anleitung für Shop-Look-Bilder und Google Lens, Hinweis bei unruhigem Hintergrund.

## 0.5.0 · 30.11.2026
- **Echte Bilder:** Jedes Teil bekommt ein echtes Produktbild über Foto, „Bild einfügen“ (aus Shop oder Websuche kopiert), Bild-Link, Shop-Link (Link-Vorschau) oder „Automatisch finden“ (Open Beauty Facts für Parfüm, Deo, Pflege; Auswahl bestätigt der Nutzer). Bilder werden über den freien Bild-Proxy wsrv.nl geladen, freigestellt und lokal gespeichert. Neue Übersicht „Echte Bilder“, Hinweise auf Heute und in der Garderobe.

## 0.4.0 · 30.11.2026
- Anprobe **Mitbewegen**: Frontkamera erkennt die Körperhaltung (MediaPipe Pose Landmarker lite, Apache-2.0, selbst gehostet, läuft im Browser), die 3D-Figur folgt live als Spiegelbild. Figur auf Gelenke umgebaut (Rig), Ärmel, Hosenbeine, Schuhe und Uhr folgen mit. Kamerabild bleibt auf dem Gerät.

## 0.3.0 · 30.11.2026
- Neuer Tab **Anprobe**: 3D-Figur (three.js, eigene Geometrie) mit Grösse, Statur und Hautton, trägt die echten Teile in Farbe, Material und Schichtung, Kette und Uhr am linken Handgelenk, drehen, zoomen, als Bild speichern. Foto-Anprobe: freigestellte Kleiderfotos auf eigenem Ganzkörperfoto verschieben, skalieren, als Bild speichern. „Anprobieren“ auf jeder Look-Karte.
- Datenschutz: Beispielorte aus Platzhaltern und Doku entfernt.

## 0.2.0 · 30.11.2026
- Favoriten: Lieblingslooks, Lieblingskombis mit Bonus im Generator, Lieblingsteile, Bereich „Favoriten“, Herz direkt auf Garderobe-Kacheln.
- Start mit „Loslegen“: Stil-Profil vorbelegt (ohne persönliche Daten), Standort per Tipp, Startprofil-Code aus der Zwischenablage.
- Fix: Auswahlfenster lagen unter der Tab-Leiste (Portal statt Rendern im animierten Container).

## 0.1.0 · 30.11.2026
- Erste Version: Phase 1 bis 3 plus Reisen, Entdecken, Kalender, Statistik, Wäsche.
- Look-Engine mit Wärmepunkten, Formalität, Farbharmonie, Schmuckregeln (Kette immer, links Uhr oder Armband), Duft- und Deo-Engine.
- Scanner: Foto, Stapel, Barcode/QR, OCR, Namenssuche, Link/Screenshot.
- Backup mit AES-256-GCM (PBKDF2 600 000), App-Sperre.
