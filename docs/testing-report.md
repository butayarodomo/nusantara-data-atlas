# Testing & Verification Report — Nusantara Data Atlas

**Verified By:** `@qa-verifier`  
**Repository:** `/home/debian/work/nusantara-data-atlas`  
**Runtime:** Node.js `v22.23.5`, Python Playwright `1.65.2` (Headless Chromium)  
**Date:** 2026-11-27

---

## 1. JSON & Data Contract Audit

Verified all 11 JSON datasets under `app/data/` against `app/data/data-bundle.min.js` and the JavaScript consumers (`app/js/data-engine.js`, `app/js/sections.js`, `app/js/economy-view.js`, `app/js/regional.js`, `app/js/explorer.js`, `app/js/chart-engine.js`):

- **Bundle Parity:** All 11 keys in `window.__NUSANTARA_DATA__` (`national-overview`, `economy`, `population`, `demographics`, `regions`, `education`, `health`, `poverty`, `infrastructure`, `environment`, `metadata`) match their corresponding `app/data/*.json` files byte-for-byte on JSON serialization (`11/11` exact matches).
- **Indicator & Regional Counts:**
  - `NA.data.getAllIndicators()`: **157** unique national time-series indicators across 9 domain datasets (`1951–2026`), plus **8** provincial cross-sectional series (`PROV.*`) synthesized in `explorer.js` (**165** searchable series in Data Explorer).
  - `regions.json`: **38** Indonesian provinces across **7** island regions (`Sumatra`, `Java`, `Bali & Nusa Tenggara`, `Kalimantan`, `Sulawesi`, `Maluku`, `Papua`) with `38/38` non-null entries across all 17 provincial metrics (`2025–2026`) and `38/38` cartogram abbreviation matches (`abbr` codes) in `app/js/regional.js`.
  - `demographics.json`: `population_pyramid` (`2025`) contains **17** five-year cohorts (`0-4` through `80+`, `total_male: 143,527,521`, `total_female: 142,193,716`).
  - `economy.json`: **45** indicators covering all **13** economic topics in `economy-view.js` (`GDP`, `GDP Growth`, `GDP per Capita`, `Inflation`, `CPI`, `Unemployment`, `Labor Force Participation`, `Gov Expenditure`, `National Debt`, `FDI`, `Exports & Imports`, `Trade Balance`, `Currency & Monetary`), including `IMF.GOV.EXP.GD.ZS` (`2024: 16.84%`), `WB.QPSD.GOV.DEBT.GD.ZS` (`2024: 38.97%`), and `BPS.TPT.NATIONAL` (`2026: 4.75%`).
- **JS Syntax Check:** All 10 files in `app/js/` passed `node --check`.

---

## 2. Issues Found During Initial QA & Confirmed Resolved

All 7 defects discovered during the initial audit and browser/visual verification were fixed by `@ui-architect` and `@viz-engineer` and re-verified after their final edits:

1. **`app/js/sections.js` (`renderInfrastructure`):** `findIndicator(list, ['sanitation', 'sh.sta.bass'])` matched `SH.H2O.BASW.ZS` (`subcategory: "Water & Sanitation"`) before checking `'sh.sta.bass'`, plotting Drinking Water twice. Fixed by prioritizing `'sh.h2o.basw'` and `'sh.sta.bass'`; re-test confirmed 4 distinct legend series (Electricity, Internet, Drinking Water, Basic Sanitation).
2. **`app/js/sections.js` (`renderIndicatorTableSection`):** Passing `key: '_formattedValue'` with `numeric: true` caused string sorting (`"7.62"` above `"68.21"` and `"285.72M"`). Fixed by sorting on numeric `key: 'value'` and formatting via `r._formattedValue`; re-test confirmed numeric descending sort (`287.20M`, `285.72M`, `143.53M`, `142.19M`, `149.8`, `68.21`).
3. **`app/css/main.css` (`.header-search input`):** `padding: 0 38px 0 36px` caused search placeholder text to collide with the `"Explore"` button at `390x844` and `1280x800`. Increased right padding to `76px`; visually verified zero overlap in `mobile-overview.png` and `desktop-overview.png`.
4. **`app/css/charts.css` (`.province-tile`):** `stroke` and `stroke-width: 3px` on `<g class="province-tile.is-selected">` cascaded onto child `<text>` elements, smudging the selected tile's label (`JK`). Scoped stroke rules to `rect`; visually verified crisp `"JK / 85.9"` text in `#/regions`.
5. **`app/js/regional.js` (`renderDetailPanel` / `showTip`):** Appending `m.unit` after `NA.data.formatNumber(val, m.unit, ...)` produced double `% %` on percentage rows. Suppressed duplicate `%` suffix (`double_pct_present: false` verified).
6. **`app/js/explorer.js`:** Replaced `'Selected ✓'` (rendered as missing-glyph tofu box in headless Linux Chromium) with `'Selected'` (visually verified in `desktop-explorer.png`).
7. **`app/js/explorer.js`:** Selecting a provincial cross-section (`PROV.*`) alongside national time-series previously merged years and province names on one X-axis. Updated to automatically engage Multi-Panel mode (`Mixed National + Provincial Axes: Multi-Panel Active`, `3` separate SVG panels and `3` separate raw tables verified).

---

## 3. Runtime Determinism & Kit Compliance

### Determinism Check (`main.ts`)
Commands run:
```sh
MAKEFUN_OUTPUT_DIR=/tmp/nda-out-1 node /home/debian/work/nusantara-data-atlas/main.ts
MAKEFUN_OUTPUT_DIR=/tmp/nda-out-2 node /home/debian/work/nusantara-data-atlas/main.ts
diff -rq /tmp/nda-out-1 /tmp/nda-out-2
sha256sum /tmp/nda-out-1/dossier.json /tmp/nda-out-2/dossier.json
```
- **Directory Diff:** `0` differences (`DETERMINISTIC_IDENTICAL`).
- **`dossier.json` SHA-256 (both runs):** `ee72ea76c8bd36b0440753774f67695c78e3fba832a00fabba15013f1cb019b3`
- **`vendor/makefun-frontend.ts` SHA-256:** `4c8da1c8e76490b3a847670f49137d3ec23953e3c988fe6a6cb320fce5739240` (exact match to `/home/debian/work/bounty-kit/best-national-statistics-site-20261126-0539-kit/starter/vendor/makefun-frontend.ts`).
- **Dossier Load Totals (`dossier.json`):**
  - First load: `16` files, `770,608` bytes raw (`150,489` bytes gzip-9)
  - Loaded later by `import()`: `0` files, `0` bytes
  - Whole `app/`: `40` files, `1,263,401` bytes across `6` directories (`26` source files `770,438` bytes; `1` vendored bundle `app/data/data-bundle.min.js` `487,576` bytes; `13` SVG assets `5,387` bytes)

### Kit CLI Check (`makefun.mjs check`)
Command run:
```sh
node /home/debian/work/bounty-kit/best-national-statistics-site-20261126-0539-kit/cli/makefun.mjs check --repo /home/debian/work/nusantara-data-atlas --worktree --json
```
- **Commit / Snapshot Checked (post-polish):** `worktree@2c02ec56e1af` (`53` files, `2,128,070` bytes — checked immediately before updating `docs/testing-report.md` with post-polish results)
- **`competition_open`:** `PASS`
- **`snapshot`:** `PASS`
- **`license_osi`:** `PASS` (`LICENSE` declares SPDX `MIT`)
- **`entrypoint`:** `PASS` (`main.ts` selects `node22`)
- **`transcripts_present`:** `FAIL` (expected in pre-submission worktree check because `--transcripts` is bundled at final submission)
- **Overall `ok`:** `false` (solely due to `transcripts_present` before final transcript bundle)

---

## 4. Offline & Browser Functional QA (Playwright Chromium)

Executed automated Playwright Chromium verification against **both**:
1. `file:///home/debian/work/nusantara-data-atlas/app/index.html`
2. Local static HTTP (`http://127.0.0.1:<port>/index.html`)

With Playwright route interception aborting any non-local request (`!(url.startsWith("file://") || url.startsWith("http://127.0.0.1:") || url.startsWith("data:") || url.startsWith("blob:"))`):

| Check Category | `file://` Result | `http://127.0.0.1` Result |
|---|---|---|
| External network requests | `0` | `0` |
| Failed resource loads (`requestfailed`) | `0` | `0` |
| Console errors (`console.type === 'error'`) | `0` | `0` |
| Uncaught `pageerror` exceptions | `0` | `0` |
| Routes verified (`11/11`) | `11/11` pass | `11/11` pass |
| `NaN` / `undefined` strings in visible DOM | `0` | `0` |
| Non-empty rendered `<svg>` charts | All charts non-empty (`svgCount === nonEmptySvgs`) | All charts non-empty (`svgCount === nonEmptySvgs`) |

### All 11 Routes Summary (`1280x800`)
- `#/overview`: `2` SVGs (GDP growth bar, Population area), `10` headline KPI cards, `4` Featured Data Stories.
- `#/economy`: `5` SVGs (spotlight area, GDP growth vs. inflation line, sector donut, trade balance line, labor participation/unemployment line), `1` summary table (`13` rows).
- `#/population`: `3` SVGs (17-cohort pyramid, age structure line, urban/rural donut), `1` indicator table (`24` rows).
- `#/regions`: `4` SVGs (38-province schematic cartogram, comparison horizontal bar, island-region heatmap, top-12 horizontal bar), `2` tables (`49` total rows across detail + 38-province directory).
- `#/education`: `2` SVGs (3-tier enrollment line, provincial mean schooling horizontal bar), `1` indicator table (`17` rows).
- `#/health`: `2` SVGs (life expectancy area, infant/under-5 mortality line), `1` indicator table (`23` rows).
- `#/poverty`: `2` SVGs (national & 2021 PPP poverty line, highest provincial poverty horizontal bar), `1` indicator table (`16` rows).
- `#/infrastructure`: `2` SVGs (4-series electricity/internet/water/sanitation line, mobile subscriptions area), `1` indicator table (`16` rows).
- `#/environment`: `2` SVGs (indexed CO2 vs. renewable energy line, forest area), `1` indicator table (`16` rows).
- `#/explorer`: `1` SVG (default 2-series Normalized Index line), `1` raw observations table (`26` rows).
- `#/methodology`: `0` SVGs, `2` tables (`10` total rows covering official source provenance registry + logged missing/archived WDI series), methodological notes.

### Interactive Controls Verified (`http://127.0.0.1`)
- **Theme Toggle:** `light` (`rgb(246, 247, 245)`) ↔ `dark` (`rgb(11, 19, 30)`) verified.
- **Global Search:** Submitting `"poverty"` navigated to `#/explorer?q=poverty` and filtered the indicator list to `17` matching items.
- **Economy & Trade:** `13` topic pills verified; switching to `Gov Expenditure` (`2024`) and `National Debt` (`2024`) with `2015+` preset yielded `0` empty charts; Chart/Table toggle rendered `10` data rows; CSV download triggered (`indonesia-economy-WB.QPSD.GOV.DEBT.GD.ZS.csv`).
- **Population & Society:** Pyramid toggle `Share (%)` → `Population` updated subtitle to `Population count per 5-year age cohort`; numeric `Latest Value` descending sort verified.
- **38 Provinces Atlas:** `38` `.province-tile` elements rendered; hover tooltip appeared (`tooltip_visible_on_hover: true`); clicking `Papua Pegunungan` updated detail panel (`double_pct_present: false`); `3` comparison cards active; region/search filter (`Papua` + `"Selatan"`) reduced directory to `1` row; CSV download triggered (`indonesia-38-provinces-statistics.csv`).
- **Data Explorer:** `165` initial series (`8` provincial); selecting a `PROV.*` indicator alongside national series activated `Mixed National + Provincial Axes: Multi-Panel Active` (`3` SVGs, `3` raw tables); `Multi-Panel` (`2` SVGs) and `Raw Overlay` + `Bar` (`52` bar rects) verified; CSV download (`nusantara-explorer-export.csv`) and `Copy Provenance JSON` (`Copied`) verified.

---

## 5. Responsive Viewports & 4x CPU Throttling

- **Responsive Overflow Matrix (`55/55` pass):** Tested all **11** routes across **5** viewports (`1440x900`, `1280x800`, `768x1024`, `390x844`, `360x800`). All `55` combinations satisfied `document.documentElement.scrollWidth <= window.innerWidth` (**0** horizontal overflows).
- **Mobile Navigation Drawer (`390x844`):** `#nav-drawer-toggle` opened `#site-sidebar` (`is-open`), and `#sidebar-close-btn` closed it cleanly.
- **4x CPU Throttling (`Emulation.setCPUThrottlingRate(4)` at `1280x800`):**
  - `#/overview`: `780.7 ms`
  - `#/economy`: `510.8 ms`
  - `#/regions`: `462.6 ms`
  - `#/explorer`: `482.0 ms`
  - Errors (`ext` / `fail` / `console` / `pageerror`): `0` across all 4 throttled routes.

---

## 6. Screenshot Verification

Starter JPEG screenshots (`1-recipes.jpg`, `2-recipe.jpg`, `3-recipe-phone.jpg`) were removed after capturing and visually inspecting the 4 production PNGs (`device_scale_factor=1`, lossless PNG compression applied to `desktop-overview.png`):

| File | Route | Viewport | Dimensions | Bytes | KiB | `<= 256 KiB` | Bounds (`long <= 1280, short >= 360`) |
|---|---|---|---|---:|---:|---|---|
| `screenshots/desktop-overview.png` | `#/overview` | `1280x800` | `1280x800` | `231,035` | `225.6` | Pass | Pass |
| `screenshots/desktop-economy.png` | `#/economy` | `1280x800` | `1280x800` | `153,201` | `149.6` | Pass | Pass |
| `screenshots/desktop-explorer.png` | `#/explorer` | `1280x800` | `1280x800` | `173,264` | `169.2` | Pass | Pass |
| `screenshots/mobile-overview.png` | `#/overview` | `390x844` | `390x844` | `175,207` | `171.1` | Pass | Pass |

- **Visual Inspection:** All 4 PNGs (plus `#/regions`) were inspected via `read_file` with zero clipped controls, zero overlapping header/chart text, zero missing-glyph boxes, and crisp contrast on selected cartogram tiles.
- **Cover Ordering Note:** `vendor/makefun-frontend.ts` orders `screenshots/` alphabetically (`cover: 0` currently resolves to `desktop-economy.png` ahead of `desktop-explorer.png` and `desktop-overview.png`). If `desktop-overview.png` is preferred as `cover: 0`, prefix the 4 filenames `1-desktop-overview.png`..`4-mobile-overview.png` and update `shots.json` accordingly.
