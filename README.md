# nusantara-data-atlas

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/butayarodomo/nusantara-data-atlas/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/butayarodomo/nusantara-data-atlas/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

**Nusantara Data Atlas — Understanding Indonesia Through Data.** An offline-first static national statistics web application for the Republic of Indonesia, featuring 157 multi-decade time-series indicators (1951–2026), all 38 Indonesian provinces across 7 island regions, a 17-cohort population pyramid, a 13-topic Economic Intelligence suite, a Schematic Archipelago Cartogram, and an interactive Data Explorer with CSV export.

## Features

- **100% Offline Static Architecture:** Runs directly from `app/index.html` over `file://` or any static HTTP server with zero external network requests, zero build steps, and zero third-party CDNs.
- **Verified Multi-Source Data:** Official series from World Bank WDI (`IDN`), BPS-Statistics Indonesia (2025–2026 Susenas, Sakernas, National Accounts, SP2020 IPM across all 38 provinces), UNDP HDR 2025, and World Bank QPSD / IMF via Our World in Data.
- **Custom Native SVG Visualization Engine:** 10 responsive chart types (`line`, `area`, `bar`, `horizontalBar`, `donut`, `pyramid`, `comparative`, `heatmap`, `table`, `sparkline`) with interactive mouse/keyboard tooltips, ARIA descriptions, and Chart/Table toggles.
- **Documentation:** See [`docs/dossier.md`](docs/dossier.md) and [`docs/data-sources.md`](docs/data-sources.md) for architecture, provenance, methodology, and limitations.

## Run it

```sh
node serve.ts
# Open http://localhost:8080 (or open app/index.html directly in a browser)

# Generate /output dossier (Node 22.18+)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=0g79nxv3&utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>
