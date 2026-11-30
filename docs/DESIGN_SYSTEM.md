# Design-System

**Richtung:** Quiet Luxury, Editorial, europäisch. Eigene Gestaltung nach Referenzen (keine fremden Logos, Bilder oder Texte).

**Farbrollen (`src/styles.css`):** bg, surface, surface-2, line, ink, muted, faint, accent (Champagner/Bronze), accent-soft, on-ink, good (Salbei), warn, bad, photo (immer helle Produktkachel). Hell: Elfenbein #F5F2EC, Ink #161514. Dunkel: #0D0D0C, Ink #EEEAE2, Akzent #CDB68F.

**Kontrast (WCAG AA, geprüft 30.11.):** Text auf Hintergrund mindestens 4,5:1 für ink, muted, faint, accent, good, warn, bad in hell und dunkel.

**Schrift:** Cormorant Garamond (Titel, Noten, Editorial) und Jost (UI, Wortmarke mit 0,42 em Tracking), beide OFL, lokal gebündelt. Grössen: Display 2,35 rem, Titel 1,6 rem, Body 0,95 rem, Small 0,82 rem, Label 0,68 rem in Versalien mit 0,16 em.

**Bewegung (apple-design):** Rückmeldung beim Drücken (scale 0,97), Sheets mit Ziehen zum Schliessen und Geschwindigkeits-Schwelle, sanfte Einblendungen 360 bis 420 ms ohne Überschwingen, `prefers-reduced-motion` und `prefers-reduced-transparency` respektiert. Navigation als durchscheinende Glasleiste mit Safe-Area.

**Komponenten (`src/ui/kit.tsx`):** Page, Section, Card, Button (primary, secondary, ghost, accent, danger), IconBtn, Chip, ChipRow, Segmented, Field, Input, Select, TextArea, Toggle, Sheet, Empty, ScoreBadge, Meter, Badge, Stars, Toast, Spinner.

**Silhouetten (`src/ui/garments.tsx`):** 40 eigene SVG-Formen, eingefärbt mit der Teilfarbe, solange kein Foto existiert.
