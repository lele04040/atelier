# Datenschutz

- Alle Daten und Fotos liegen nur in der IndexedDB des Geräts. Kein Server, kein Konto, kein Tracking, keine Werbung.
- Die Webseite (GitHub Pages) enthält nur den App-Code, keine persönlichen Daten. `noindex` und `robots.txt` halten Suchmaschinen fern.
- Anprobe: 3D-Figur-Einstellungen und das Anprobe-Foto bleiben lokal wie alle anderen Daten. Mitbewegen: Das Kamerabild wird nur im Browser ausgewertet (MediaPipe, Programm und Modell liegen auf der ATELIER-Seite selbst), nie gespeichert oder gesendet.
- Fotos werden beim Import neu kodiert: EXIF und GPS werden entfernt.
- Externe Abrufe nur bei Nutzung: Open-Meteo (Koordinaten des gewählten Orts), Open Beauty Facts (Barcode oder Suchbegriff), jsDelivr/Hugging Face (Programmdateien für OCR/KI). Keine persönlichen Daten.
- Claude-Brücke: Text wird nur in die Zwischenablage kopiert, gesendet wird nur, was der Nutzer selbst in Claude einfügt.
- QR-Links werden angezeigt und nie automatisch geöffnet.
- App-Sperre: PIN als PBKDF2-Hash (210 000 Runden), optional lokaler Passkey. Backups optional AES-256-GCM, Schlüssel per PBKDF2-SHA-256 (600 000 Runden).
- Löschen: Einstellungen → Daten → Alle Daten löschen. Grundsätze nach Schweizer DSG und DSGVO: Datenminimierung, lokale Verarbeitung, Kontrolle beim Nutzer.
