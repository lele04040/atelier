# Stil-Engine (`src/engine/outfit.ts`)

**Slots:** base, mid, jacket, coat, bottom, shoes, neck, wrist, ring, belt, scarf, head, eyes, gloves, bag, fragrance, deo.

**Harte Regeln (`hardBlock`):** Wollmantel > 18 °C, Daunen > 12 °C, Strick > 24 °C, Rollkragen > 20 °C, Shorts < 17 °C, Sandalen < 18 °C, Wildleder bei Regen, Formalität ausserhalb der Toleranz des Anlasses (ausser High-Low-Sneakers), Palette bei All Black und Black and White. Schichtregeln: zwei Hauptjacken nur Blazer unter Mantel, unter Rollkragen/Hoodie nur T-Shirt-artiges, Polo nur unter offenen Layern.

**Wärme:** Ziel Oberkörper `1 + (24 − T) × 0,28` (1 bis 8,5), T = gefühlte Temperatur (Tag 65/35, Abend 35/65) minus gelerntem Wärme-Offset.

**Kriterien und Gewichte:** Farbe 16, Anlass 14, Wetter 14, Stil 12, Eleganz 8, Silhouette 7, Accessoires 7, Material 6, Parfüm 5, Vorlieben 5, Deo 3, Vielseitigkeit 3. Fehlende Kriterien werden neu gewichtet. Anzeige `score/10` mit Komma.

**Suche:** Kern-Kombinationen (Oberteil × Hose × Schuh, je Pool vorgefiltert) → Top 40 → Schichten (Mid × Jacke × Mantel mit Wärmefenster ±3,2) → Diversität (mindestens 2 verschiedene Teile) → Accessoires, Duft, Deo.

**Varianten:** sicher (Favoriten, bewährt), elegant (+0,45 Formalität), modern (High-Low), mutig (selten Getragenes, mehr Zufall), minimal (wenig Farben und Accessoires).

**Schmuck:** Kette immer (sichtbar je Ausschnitt und Anlass), linkes Handgelenk Uhr oder Armband nach Anlass, Metall passend zu Silber, Accessoire-Budget aus dem Profil.

**Lernen:** `learning.ts` verschiebt Wärme, Formalität je Anlass, Sprühstösse, Farbpaare, Teile und Kategorien. Alles im Profil sichtbar und zurücksetzbar.
