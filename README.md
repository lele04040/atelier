# ATELIER · The Art of Personal Style

**Live:** https://lele04040.github.io/atelier/

Private, installierbare Web-App (PWA) für Garderobe, Outfits, Parfüm, Deo und Pflege. Läuft im Browser und auf dem iPhone-Home-Bildschirm, speichert alles **nur lokal** (IndexedDB), braucht kein Konto und verursacht keine laufenden Kosten.

- **Für den Nutzer:** [ANLEITUNG.md](ANLEITUNG.md)
- **Stand:** [PROJECT_STATUS.md](PROJECT_STATUS.md)
- **Auftrag:** [MASTERPROMPT.md](MASTERPROMPT.md)
- **Technik:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATA_MODEL.md](docs/DATA_MODEL.md), [docs/STYLE_ENGINE.md](docs/STYLE_ENGINE.md), [docs/FRAGRANCE_ENGINE.md](docs/FRAGRANCE_ENGINE.md), [docs/SCANNER.md](docs/SCANNER.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [docs/TESTING.md](docs/TESTING.md), [docs/PRIVACY.md](docs/PRIVACY.md), [docs/COSTS.md](docs/COSTS.md), [docs/FEATURES.md](docs/FEATURES.md), [docs/ROADMAP.md](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md)

## Starten

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: Engine, Regeln, Backup
npm run build      # dist/ (statisch, PWA)
npm run preview    # gebaute Version lokal
```

## Veröffentlichen (GitHub Pages)

`.github/workflows/deploy.yml` baut und testet bei jedem Push auf `main` und veröffentlicht `dist/` auf GitHub Pages. Einmalig im Repo: *Settings → Pages → Source: GitHub Actions*. Bei GitHub Free muss das Repo dafür öffentlich sein. Das ist unkritisch, weil im Code keine persönlichen Daten liegen.

## Backup

App → Profil → Einstellungen → Sicherung: ZIP mit allen Daten und Fotos, optional AES-256-verschlüsselt (`.atelier`). Wiederherstellen im Onboarding oder in den Einstellungen.
