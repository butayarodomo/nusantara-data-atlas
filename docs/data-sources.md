# Data Sources & Provenance — Nusantara Data Atlas

**Subject Country:** Republic of Indonesia (`IDN`)  
**Administrative Scope:** National + 38 Provinces across 7 Island Regions  
**Total Unique Time-Series Indicators:** 157 (1951–2026) + 17 five-year age-sex pyramid cohorts (2025) + 17 provincial indicators across 38 provinces (2025–2026)  
**Data Integrity Standard:** Zero fabricated, interpolated, or placeholder figures. Missing observations are explicitly marked `null` and documented below.

---

## 1. Official Source Catalog

All indicators stored in `app/data/` were retrieved on **2026-11-27** (UTC) from official international and Indonesian statistical authorities:

| Source Authority | Domains Covered | Indicators | Year Span | Retrieval Timestamp | Reference URL |
|---|---|---:|---|---|---|
| **World Bank, World Development Indicators (WDI)** | Macroeconomy, Population, Age-Sex Cohorts, Education, Health, Poverty, Infrastructure, Environment | 136 | 1960–2025 | `2026-11-27T08:41:17Z` | `https://data.worldbank.org/country/indonesia` |
| **BPS-Statistics Indonesia (Badan Pusat Statistik)** | All 38 Indonesian Provinces (Population, GRDP, IPM/HDI, Poverty, Unemployment, Literacy, Mean/Expected Years of Schooling, Gini, Water & Sanitation) + National Benchmarks | 26 | 2025–2026 | `2026-11-27T08:43:07Z` | `https://www.bps.go.id/` |
| **UNDP Human Development Report Office (HDR 2025)** | Human Development Index (HDI), IHDI, GDI, GII, PHDI, Expected/Mean Years of Schooling | 7 | 1990–2023 | `2026-11-27T08:44:38Z` | `https://hdr.undp.org/data-center/documentation-and-downloads` |
| **World Bank QPSD & IMF Public Finances via Our World in Data** | Gross Public Sector Debt (% of GDP) and General Government Expenditure (% of GDP) | 2 | 1951–2024 | `2026-11-27T08:48:07Z` | `https://ourworldindata.org/grapher/gross-public-sector-debt-as-a-proportion-of-gdp` |

*(Note: Individual indicator totals by source reflect domain tags stored in `app/data/metadata.json`; overlapping series across datasets share canonical IDs so the total unique indicator count across the 8 topic files is 157.)*

---

## 2. Dataset Inventory (`app/data/`)

The static data layer comprises 11 structured JSON files plus a classic-script offline bundle (`app/data/data-bundle.min.js`) exposing `window.__NUSANTARA_DATA__`:

| File | Size (bytes) | Records / Structure | Year Span | Notes |
|---|---:|---|---|---|
| `national-overview.json` | 58,191 | 10 `headline_indicators`, `historical_comparisons`, 4 `stories` | 1960–2025 | Curated national snapshot; links directly to topic routes and indicator IDs |
| `economy.json` | 116,586 | 45 indicators | 1951–2026 | Covers GDP, GDP growth, GDP/capita, CPI/inflation, unemployment, labor force, fiscal expenditure, debt, FDI, trade, and monetary metrics |
| `population.json` | 29,231 | 11 indicators | 1960–2026 | Total population, growth, urban/rural share, birth/death/fertility rates, migration, density |
| `demographics.json` | 35,681 | 13 indicators + `population_pyramid` | 1960–2025 | Dependency ratios, age brackets (`0-14`, `15-64`, `65+`), and 2025 17-cohort pyramid (`0-4` to `80+`, Male `143,527,521` / Female `142,193,716`) |
| `regions.json` | 60,305 | National ref + 38 provinces + 7 island summaries | 2025–2026 | 17 metrics per province (`population`, `grdp_billion_idr`, `grdp_per_capita_thousand_idr`, `grdp_growth_pct`, `poverty_rate_pct`, `hdi`, `life_expectancy_years`, `unemployment_rate_pct`, `mean_years_schooling`, `expected_years_schooling`, `literacy_rate_pct`, `gini_ratio`, `water_access_pct`, `sanitation_access_pct`, etc.) |
| `education.json` | 33,696 | 17 indicators | 1970–2026 | Adult/youth literacy, primary/secondary/tertiary enrollment, pupil-teacher ratio, spending, UNDP schooling indices |
| `health.json` | 47,565 | 23 indicators | 1960–2026 | Life expectancy (total/M/F), infant/under-5/maternal mortality, immunization, physicians, beds, health expenditure, stunting/undernourishment |
| `poverty.json` | 32,347 | 16 indicators | 1984–2026 | BPS national poverty headcount, WDI 2021 PPP lines (`$3.00`, `$4.20`, `$8.30`), Gini index, income/consumption quintiles |
| `infrastructure.json` | 31,191 | 16 indicators | 1960–2025 | Electricity access (total/urban/rural), internet penetration, mobile subscriptions, fixed broadband, clean water, basic sanitation |
| `environment.json` | 37,262 | 16 indicators | 1961–2025 | Forest area (% and sq. km), CO2 emissions per capita (`EN.GHG.CO2.PC.CE.AR5`), renewable energy share, PM2.5, protected areas |
| `metadata.json` | 5,351 | Provenance catalog, 5 limitations, 4 missing WDI series, unit conventions | — | Drives the Methodology & Sources page (`#/methodology`) |
| `data-bundle.min.js` | 487,576 | Classic-script `window.__NUSANTARA_DATA__` bundle | — | Hydrates all 11 JSON objects synchronously for `file://` offline execution |

---

## 3. Uniform Indicator Schema

Every time-series indicator object across the topic JSON files follows one consistent schema:

```json
{
  "indicator_id": "NY.GDP.MKTP.CD",
  "indicator_name": "GDP (current US$)",
  "category": "Economy & Trade",
  "subcategory": "National Accounts",
  "value": 1445642584164,
  "unit": "current US$",
  "display_unit": "current US$",
  "year": 2025,
  "geographic_level": "national",
  "geography": "Indonesia",
  "source_name": "World Bank, World Development Indicators (WDI)",
  "source_url": "https://data.worldbank.org/country/indonesia",
  "retrieved_at": "2026-11-27T08:41:17Z",
  "methodology_note": "...",
  "series": [{ "year": 1967, "value": 5667457000.0 }]
}
```

---

## 4. Unit Conventions

- `current US$`: Nominal US dollars at prevailing exchange rates.
- `current IDR`: Nominal Indonesian Rupiah.
- `Billion IDR`: Nominal Indonesian Rupiah in billions (*Milyar Rupiah*).
- `Thousand IDR`: Nominal Indonesian Rupiah in thousands (*Ribu Rupiah*).
- `Index (0-100)`: BPS provincial/national *Indeks Pembangunan Manusia* (IPM) scaled `0–100`.
- `Index (0-1)`: UNDP Human Development Index (HDI) and BPS Gini Ratio scaled `0–1`.

---

## 5. Known Methodological Notes & Missing Data

### Methodological Limitations (Recorded in `metadata.json`)
1. **2022 Papua 38-Province Administrative Expansion:** Indonesia expanded from 34 to 38 provinces in 2022 (adding *Papua Selatan*, *Papua Tengah*, *Papua Pegunungan*, and *Papua Barat Daya*). BPS 2025–2026 tables report all 38 provinces individually, whereas pre-2023 provincial historical series were recorded under parent *Papua* and *Papua Barat*.
2. **WDI 2021 PPP International Poverty Line Revision:** In 2025, World Bank WDI migrated international poverty lines from 2017 PPP (`$2.15`/`$3.65`/`$6.85`) to 2021 PPP (`$3.00`/`$4.20`/`$8.30` per day). Both the 2021 PPP WDI series and BPS national poverty headcounts are preserved in original units.
3. **Publication Lags & Survey Cycles:** WDI cross-national series carry 1–2 year publication lags (e.g., literacy 2020/2022, renewable energy share 2021, UNDP HDR 2023). BPS *Susenas* (poverty/Gini) is published semi-annually (March/September) and *Sakernas* (unemployment) in February/August.
4. **Central Government Fiscal Lag in WDI:** WDI central government expense/debt series (`GC.XPN.TOTL.GD.ZS`, `GC.DOD.TOTL.GD.ZS`) for `IDN` end in 2009; 2015–2024 public debt and general government expenditure trajectories are supplemented from World Bank QPSD and IMF via Our World in Data.
5. **Provincial GRDP vs. National GDP Statistical Discrepancy:** Per BPS national accounts methodology, the sum of 38 provincial GRDPs differs slightly from national GDP due to statistical discrepancy and unallocated offshore/extraterritorial activity.

### Logged Missing / Archived WDI Series
The following WDI codes returned null or empty series for `IDN` and are explicitly logged in `metadata.json`:
- `SH.STA.SMSS.ZS` — People using safely managed sanitation services (% of population): all observations for Indonesia are `null` in WDI.
- `EN.ATM.CO2E.PC` — Legacy WDI CO2 per capita code returned no observations; superseded by `EN.GHG.CO2.PC.CE.AR5`.
- `SI.POV.URHC` — Urban poverty headcount ratio at national poverty lines (WDI returned no observations for `IDN`; urban/rural poverty dynamics are instead cited from BPS Susenas notes).
- `SI.POV.RUHC` — Rural poverty headcount ratio at national poverty lines (WDI returned no observations for `IDN`).
