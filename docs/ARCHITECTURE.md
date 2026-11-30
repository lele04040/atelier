# Architektur

```
src/
  lib/       Daten & Plattform: types, taxonomy (150+ Unterkategorien), colors (Lab, Harmonie), db (Dexie),
             settings, weather (Open-Meteo), image (Resize, Freistellen, Farben, Hash), backup (ZIP + AES), lock, demo, i18n, router, hooks
  engine/    Reine Logik ohne UI: outfit (Generator, Bewertung, Tausch), occasions (Anlässe, Stile, Presets),
             fragrance, deo, grooming (Routinen, Konflikte), travel, discover (Lücken, Shops, Stile), assistant (Offline-Chat),
             claude (Claude-Brücke), learning (Feedback, Tragen)
  catalog/   Kuratierte Kataloge: Parfüms (rund 60), Pflege und Deo (The Ordinary u. a.), Kleidungs-Ikonen, Suche
  scan/      lookup (Open Beauty Facts), parse (OCR-Text, Links), engines (Barcode, OCR, optionale KI, lazy)
  ui/        kit (Bausteine), garments (eigene Silhouetten), media (Bilder, Collagen, PNG), LookCard, ItemEditor
  screens/   Today, Wardrobe, ItemDetail, Scan, Stylist, Profile, Fragrance, Grooming, Travel, Discover, Settings, More
```

## Entscheidungen
| Entscheidung | Warum |
|---|---|
| Vite + React statt Next.js | Rein statische PWA, kein Server, schneller Build |
| Dexie/IndexedDB, Bilder als Blob | Offline, grosse Datenmengen, Migrationen |
| Engine rein funktional | Testbar mit Vitest, später auch serverlos nutzbar |
| Hash-Routing, `base: './'` | GitHub Pages ohne Rewrite-Regeln, Ordner-unabhängig |
| Eigene Komponenten statt shadcn | Massgeschneiderter Look, weniger Abhängigkeiten |
| Lazy-Loading für OCR, KI, Barcode | Startbundle klein, Funktionen erst bei Bedarf |
| Claude-Brücke statt API | Nutzt bestehendes Abo, keine Kosten, keine Schlüssel im Frontend |

## Datenfluss Look des Tages
`useEngineBase` (Items, Profil, Gelerntes, Wetter, Tragehistorie) → `generate()` (Pools je Slot, harte Regeln, Kern-Kombinationen, Schichten nach Wärme, Diversität) → `evaluate()` (12 Kriterien, Accessoires, Duft, Deo, Pflegehinweise, Begründung) → `LookCard`.
