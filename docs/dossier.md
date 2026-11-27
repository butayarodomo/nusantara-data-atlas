# Technical Dossier — Nusantara Data Atlas

**Tagline:** *Understanding Indonesia Through Data.*  
**Competition:** `best-national-statistics-site-20261126-0539`  
**Runtime:** Static HTML5 / CSS3 / Classic Vanilla JS (zero build step, zero external network dependencies)

---

## 1. Product Overview

**Nusantara Data Atlas** is an offline-first national statistical compendium for the **Republic of Indonesia** covering national macroeconomics, demographics, 38-province regional disparities, human development, infrastructure, and climate indicators.

The application provides 11 hash-routed views accessible from a persistent editorial sidebar (collapsing to an accessible drawer on mobile and tablet screens):
1. **National Overview (`#/overview`)** — Executive "Indonesia at a Glance" banner, 10 headline KPI cards with historical baselines, primary macroeconomic & demographic preview charts, and 4 interactive Featured Data Stories linking to topic modules.
2. **Economy & Trade (`#/economy`)** — Interactive 13-topic economic intelligence suite (GDP, GDP growth, GDP/capita, inflation, CPI, unemployment, labor force participation, government expenditure, national debt, FDI, exports & imports, trade balance, currency/monetary) with topic/series switchers, year-range controls, sector composition donut, trade balance chart, clickable summary table, JSON copy, and CSV export.
3. **Population & Society (`#/population`)** — Total population trajectory (1960–2026), age-bracket structure, urban vs. rural share, fertility/birth/death transitions, and an interactive 17-cohort 2025 Indonesia Population Pyramid.
4. **38 Provinces Atlas (`#/regions`)** — Schematic Regional Archipelago Cartogram of all 38 Indonesian provinces across 7 island regions (`Sumatra`, `Java`, `Bali & Nusa Tenggara`, `Kalimantan`, `Sulawesi`, `Maluku`, `Papua`), selectable choropleth metrics, click-to-inspect provincial detail cards, 3-province side-by-side comparison, regional heatmap, top-12 ranking bar chart, sortable 38-province table, and CSV export.
5. **Education (`#/education`)** — Adult/youth literacy, school enrollment ratios across levels, pupil-teacher ratio, spending, and UNDP schooling series.
6. **Health & Wellbeing (`#/health`)** — Life expectancy by sex, infant/under-5/maternal mortality reductions, immunization, physicians/hospital beds, health expenditure, and nutrition.
7. **Poverty & Inequality (`#/poverty`)** — BPS national poverty headcount, WDI 2021 PPP international poverty lines (`$3.00`, `$4.20`, `$8.30`), Gini index, and income/consumption quintiles.
8. **Infrastructure & Digital (`#/infrastructure`)** — Electricity access (national/urban/rural), internet penetration, mobile cellular & fixed broadband subscriptions, clean water, and basic sanitation.
9. **Environment & Climate (`#/environment`)** — Forest cover (`%` and `sq. km`), CO2 emissions per capita (`EN.GHG.CO2.PC.CE.AR5`), renewable energy share, air quality (`PM2.5`), and protected areas.
10. **Data Explorer (`#/explorer`)** — Full offline search & comparison workbench supporting keyword search, category/geography/year-range filters, up to 3-indicator comparative charting (Normalized Index 100, Raw Overlay, Multi-Panel), Line/Area/Bar/Table views, raw value inspector, CSV download, and provenance JSON copy.
11. **Methodology & Sources (`#/methodology`)** — Source registry, unit conventions, 5 documented methodological limitations, and 4 explicitly logged missing/archived WDI indicators.

---

## 2. Design Philosophy

- **Editorial Credibility:** Inspired by authoritative national statistical publications while maintaining a 100% original visual identity (`atlas-crest.svg`, `archipelago-motif.svg`, and 11 custom local SVG icons).
- **Palette & Semantic Tokens:** Defined in `app/css/main.css` (`Midnight Navy #101D2E`, `Deep Blue #172C46`, `Atlas Blue #3478B8`, `Emerald #159B79`, `Warm Gold #D5A64A`, `Muted Slate #77879A`, `Light Ivory #F6F7F5`, `Dark Surface #111B29`), with full Light (default) and Dark (`[data-theme="dark"]`) theme parity.
- **Typographic Hierarchy:** System editorial serif headings paired with crisp sans-serif UI text and `font-variant-numeric: tabular-nums` across all KPIs, axes, tooltips, and tables so digits align cleanly.
- **Schematic Cartogram Honesty:** Because genuine high-precision Indonesian provincial border polygons require massive GeoJSON payloads or external map tiles, `regional.js` renders an original **Schematic Regional Archipelago Cartogram** arranging all 38 provinces in geographic island clusters—never fabricating approximate border geometry.

---

## 3. Technical Architecture

- **No-Build Static Architecture:** Zero bundlers, zero package managers at runtime, zero TypeScript compilation in the browser. `main.ts` runs on Node 22 (`node main.ts`) using only the Node standard library and `vendor/makefun-frontend.ts` to copy `app/` and `screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR`) and generate canonical `/output/dossier.json`.
- **Classic-Script Module Namespace (`window.NusantaraAtlas`):**
  - `app/data/data-bundle.min.js` — synchronous/deferred global `window.__NUSANTARA_DATA__` hydration
  - `app/js/data-engine.js` — `NA.data` (section access, indicator indexing, search, number formatting)
  - `app/js/export.js` — `NA.export` (RFC 4180 CSV export with UTF-8 BOM, clipboard copy with fallback, toast notifications)
  - `app/js/filters.js` — `NA.filters` (reusable filter bars)
  - `app/js/chart-engine.js` — `NA.charts` (10 responsive native SVG/HTML chart primitives)
  - `app/js/router.js` — `NA.router` (hash-route parsing, aliases, query params)
  - `app/js/sections.js` — `NA.views` (Overview, Population, Education, Health, Poverty, Infrastructure, Environment, Methodology)
  - `app/js/economy-view.js` — `NA.views.renderEconomy`
  - `app/js/regional.js` — `NA.views.renderRegions`
  - `app/js/explorer.js` — `NA.views.renderExplorer`
  - `app/js/app.js` — bootstrapper, theme persistence, mobile drawer, global search, route lifecycle, and `window.__shotReady` hook

---

## 4. Offline Architecture

The site is designed to run identically under both `file:///.../app/index.html` and any static HTTP server (`node serve.ts`) with **zero network requests**:
1. **Pre-bundled Data Hydration:** `<script defer src="data/data-bundle.min.js"></script>` assigns all 11 datasets to `window.__NUSANTARA_DATA__`. `data-engine.js` detects `window.__NUSANTARA_DATA__` and hydrates synchronously without issuing `fetch()` calls.
2. **`file://` Guard:** In `ensureLoaded()`, if `location.protocol === 'file:'`, `fetch()` is never invoked—preventing browser CORS errors on local filesystem opens. On `http(s):`, `fetch('data/<section>.json')` serves only as a fallback if `__NUSANTARA_DATA__` is absent.
3. **100% Local Assets:** All stylesheets (`app/css/*.css`), scripts (`app/js/*.js`), SVG icons (`app/assets/icons/*.svg`), crest/motifs (`app/assets/images/*.svg`), and data files live under `app/` using relative paths. No external fonts, CDNs, or remote images exist.
4. **Safe Storage:** Theme preference (`nda-theme`) in `localStorage` is wrapped in `try/catch` so restricted/sandboxed contexts never throw.

---

## 5. Dataset Inventory

See [docs/data-sources.md](data-sources.md) for the complete dataset-by-dataset breakdown. Summary:
- **11 JSON files** (`national-overview.json`, `economy.json`, `population.json`, `demographics.json`, `regions.json`, `education.json`, `health.json`, `poverty.json`, `infrastructure.json`, `environment.json`, `metadata.json`) + `data-bundle.min.js` (`487,576` bytes).
- **157 unique time-series indicators** spanning **1951–2026**.
- **38 provinces** grouped into **7 island regions** (`Sumatra` 10, `Java` 6, `Bali & Nusa Tenggara` 3, `Kalimantan` 5, `Sulawesi` 6, `Maluku` 2, `Papua` 6), each with 17 provincial indicators (`2025–2026`).
- **2025 Population Pyramid** with **17 five-year cohorts** (`0-4` through `80+`).

---

## 6. Data Provenance

Every indicator record preserves:
- `indicator_id`, `indicator_name`, `category`, `subcategory`
- `value`, `unit`, `display_unit`, `year`, `geographic_level`, `geography`
- `source_name`, `source_url`, `retrieved_at` (`2026-11-27T08:41Z`–`08:48Z`), `methodology_note`
- `series`: array of `{ year, value }` historical observations.

Primary authorities: **World Bank WDI (`IDN`)**, **BPS-Statistics Indonesia** (Susenas, Sakernas, National Accounts, Long Form SP2020 IPM), **UNDP HDR 2025**, and **World Bank QPSD / IMF Public Finances via OWID**.

---

## 7. Statistical Methodology

- **Original Units Preserved:** Nominal USD, nominal IDR (`current IDR`, `Billion IDR`, `Thousand IDR`), percentages, rates per 1,000 / 100,000 live births, BPS IPM (`0–100`), and UNDP HDI / Gini (`0–1`) are preserved in their published units without silent rebasing.
- **Explicit Normalization in Comparison Mode:** When comparing heterogeneous indicators in Data Explorer (`Normalized Index (100)`), series are explicitly indexed to `100` at the earliest shared non-null base year (`baseValue !== 0`) and clearly labeled as an indexed comparison.
- **Missing Value Integrity:** Null or missing years are never zero-filled or linearly fabricated; charts render broken segments / `N/A` badges and display explanatory footnotes.

---

## 8. Visualization Implementation (`app/js/chart-engine.js`)

`window.NusantaraAtlas.charts` implements 10 responsive SVG/HTML visualization primitives without third-party charting libraries:
1. `line` — Single/multi-series historical trend with hover crosshair and tooltip
2. `area` — Filled area chart for volume/rate trajectories
3. `bar` — Vertical grouped/comparative bar chart
4. `horizontalBar` — Ranked horizontal bars with inline value labels (used for provincial rankings)
5. `donut` — Sector/composition donut with center total and interactive legend
6. `pyramid` — Bilateral male/female 5-year cohort population pyramid
7. `comparative` — Indexed (`Base=100`) and dual-axis comparison chart
8. `heatmap` — Island-region / multi-metric matrix with numeric cell labels (non-color encoding)
9. `table` — Sortable, accessible data table with numeric right-alignment
10. `sparkline` — Compact inline trend sparklines inside KPI cards

Every chart card includes a title/subtitle/unit header, source & year footer, mouse + keyboard tooltip, ARIA `role="img"` description, and a **Chart / Table** view toggle.

---

## 9. Accessibility

- Semantic landmarks (`<header role="banner">`, `<nav>`, `<aside>`, `<main id="main-content" tabindex="-1">`, `<footer role="contentinfo">`) and a keyboard-accessible **Skip to main content** link.
- Full `:focus-visible` focus rings, keyboard-focusable SVG data elements (`tabindex="0"`), `aria-current="page"` on active navigation links, `aria-pressed` on the theme toggle, and `aria-expanded` / `Escape`-to-close on the mobile drawer.
- `prefers-reduced-motion` support in `app/css/main.css`.
- Non-color redundancy: heatmap cells display exact numeric labels, table views complement every chart, and trend deltas use explicit `+` / `-` signs alongside color.

---

## 10. Performance Considerations

- **Zero External Requests:** Zero DNS lookups, zero remote font/CDN waterfalls, zero runtime compilation.
- **Compact Modular Footprint:** `index.html` (`7,289` B), 4 CSS files (`34,549` B raw total), 10 source JS modules (`241,194` B raw total), 13 SVG assets (`5,387` B raw total), and `data-bundle.min.js` (`487,576` B raw, classified as `*.min.js` vendored bundle so `buildDossier` excludes it from source code listings while preserving instant offline hydration).
- **Dossier Load Totals:** First load `16` files (`770,608` B raw / `150,489` B gzip-9); `0` files loaded lazily; whole `app/` is `40` files (`1,263,401` B across `6` directories).
- **Deterministic Build:** `node main.ts` runs within the 10 s wall budget and produces byte-identical `/output` trees and `dossier.json` (`sha256: ee72ea76c8bd36b0440753774f67695c78e3fba832a00fabba15013f1cb019b3`) across repeated executions.

---

## 11. Browser Compatibility

Built on standard HTML5, CSS Grid/Flexbox/Custom Properties, ES5-compatible classic JS (`var`, `function`, `Promise`), and SVG 1.1:
- **Desktop:** Chrome / Chromium (verified on Google Chrome for Testing 159 via Playwright `1.65.2`), Edge, Firefox, Safari.
- **Mobile:** Responsive breakpoints at `<1024px`, `<=768px`, and `<=480px` down to `360px` viewport width with zero horizontal overflow.

---

## 12. Testing Results

Full automated, visual, and offline verification was completed by `@qa-verifier` after the final UI/chart polish pass (see [docs/testing-report.md](testing-report.md)):

- **Data & Contract Parity:** `11/11` `window.__NUSANTARA_DATA__` bundle keys match `app/data/*.json`; `157` unique national indicators (`165` searchable in Data Explorer including `8` `PROV.*` cross-sections), `38/38` provinces across `17` metrics and cartogram tiles, `17` 2025 pyramid cohorts, `13` Economy topics, and `10/10` JS files passing `node --check`.
- **Offline & Browser QA (`file://` and `http://127.0.0.1`):** `0` external network requests, `0` failed requests, `0` console errors, `0` uncaught `pageerror` exceptions, `11/11` routes rendered with non-empty `<svg>` charts and `0` `NaN`/`undefined` strings.
- **Responsive Matrix & Throttling:** `55/55` route-by-viewport checks (`1440x900`, `1280x800`, `768x1024`, `390x844`, `360x800`) passed with `0` horizontal overflows (`scrollWidth <= innerWidth`). Under 4x CPU throttling (`1280x800`), key routes rendered cleanly (`overview 780.7 ms`, `economy 510.8 ms`, `regions 462.6 ms`, `explorer 482.0 ms`, `0` errors).
- **Determinism & Kit Pre-Check:** Repeated `node main.ts` runs produced identical outputs (`dossier.json` `sha256: ee72ea76c8bd36b0440753774f67695c78e3fba832a00fabba15013f1cb019b3`); `vendor/makefun-frontend.ts` matches the kit starter byte-for-byte (`sha256: 4c8da1c8e76490b3a847670f49137d3ec23953e3c988fe6a6cb320fce5739240`); `makefun.mjs check --worktree` passed `competition_open`, `snapshot`, `license_osi`, and `entrypoint` (only `transcripts_present` pending final transcript bundling).
- **Screenshots (`screenshots/`):** `desktop-overview.png` (`231,035` B), `desktop-economy.png` (`153,201` B), `desktop-explorer.png` (`173,264` B), and `mobile-overview.png` (`175,207` B) — all valid PNGs `<= 256 KiB` and visually inspected.

---

## 13. Known Limitations

1. **Provincial Historical Granularity (2022 Papua Split):** BPS 2025–2026 tables provide full data for all 38 provinces, but multi-year historical series prior to 2023 do not exist separately for the four newly formed Papua provinces (*Papua Selatan*, *Papua Tengah*, *Papua Pegunungan*, *Papua Barat Daya*).
2. **Schematic Cartogram vs. Topographic Polygons:** The 38-province map is an intentionally labeled geographic schematic cartogram rather than GIS boundary polygons, keeping the offline bundle lightweight and legible at all screen sizes without external tile servers.
3. **Publication Lag Across International Series:** Certain WDI/UNDP series end in 2020–2024 due to official international reporting cycles; exact reference years are displayed on every card, chart footer, and table row.
4. **First-Load Size Trade-off:** Bundling all 157 multi-decade series + 38 provinces into `data-bundle.min.js` (`487.6 KiB` raw) ensures synchronous `file://` functionality with zero CORS failures, at the cost of including that data payload in the initial page load.

---

## 14. Instructions for Running

### Serve Locally Over HTTP
From `/home/debian/work/nusantara-data-atlas`:
```sh
node serve.ts
# Opens on http://127.0.0.1:8080 (or pass --port <n>)
```

### Open Directly Offline (`file://`)
Open `app/index.html` directly in Chrome or any desktop/mobile browser—all datasets hydrate automatically from `app/data/data-bundle.min.js` with zero network access required.

### Build Output & Dossier (`main.ts`)
```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# Produces out/app/, out/screenshots/, and out/dossier.json
```
