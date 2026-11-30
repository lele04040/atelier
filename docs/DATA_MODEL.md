# Datenmodell (Dexie, Schema 1)

| Tabelle | Inhalt | Index |
|---|---|---|
| items | alle Produkte (Kleidung bis Pflege) | id, group, sub, status, favorite, updatedAt, lastWorn, barcode, demo, *colors |
| images | Blobs: original, cutout (PNG), thumb, selfie | id, kind |
| outfits | gespeicherte Looks (`kind: 'look'`) und Lieblingskombis (`kind: 'combo'`, nur einige Slots), `favorite`, Layout, Positionen | id, createdAt, favorite, occasion |
| wear | Tragetagebuch (Datum, Teile, Anlass, Note, Wetter) | id, date, outfitId |
| plans | geplante Looks im Kalender | id, date |
| feedback | Feedback-Tags je Look | id, date |
| places | Orte (Zuhause, Reiseziele) | id, name, isHome |
| trips | Reisen mit Plan und Abhakliste | id, start |
| routines | eigene Routinen (vorbereitet) | id, kind |
| settings | Profil, Prefs, Gelerntes, Sperre, Wetter-Cache | key |

`Item` (siehe `src/lib/types.ts`): `group`, `sub`, Name, Marke, Farben (benannte Palette, erste = Hauptfarbe), Material, Fit, Formalität und Wärme (optional überschreibbar), Saisons, Tags, Status, Favorit, Bewertung, Tragezähler, Kauf (Preis, Währung, Datum, Händler, Link), Barcode, Artikelnummer, Pflege, Bilder-IDs, Hash, plus je Kategorie `fragrance`, `deo`, `careInfo`, `jewelry`, `watch`. `source` und `unconfirmed` kennzeichnen automatisch erkannte Werte.

Status: available, wearing, laundry, cleaning, lent, travel, repair, low, empty, archived, sold, wishlist. Der Generator nutzt nur available, wearing, low.

## Migration
Neue Version in `src/lib/db.ts` mit `this.version(2).stores({...}).upgrade(tx => ...)` anlegen, `SCHEMA_VERSION` erhöhen. Backups tragen die Schema-Nummer, neuere Backups werden abgelehnt.
