# BIOGREEN Sustainability Assessment Platform

Official software implementation of **BIOGREEN** (**BIO**mass **GREEN**ness), the quantitative green chemistry metric for biomass-derived materials.

**Rubric v2.0** — 12 weighted criteria scored on a **0.5–10.0** scale (no negative scores). Each criterion takes one fixed level of the manuscript tables (no custom scores); Criterion 2 (transport/water) and Criterion 8 (E-Factor/PMI) are computed from numbers. `N/A` drops a criterion from the score, `A-NC` scores 0.5 with full weight, and ΔS = S_proposed − S_baseline.

## Deliverables

1. **Interactive web app** — Astro + React + TypeScript + Tailwind CSS (static export for Vercel)
2. **Desktop executables** — Tauri v2 wrappers (`.exe` / `.dmg`) built via GitHub Actions on version tags
3. **Python reference engine** — `python/biogreen_engine.py` + `python/test_biogreen.py` for manuscript Supporting Information

## Quick start

```bash
npm install
npm run dev
```

Build the static site:

```bash
npm run build
```

Run the Python reference tests:

```bash
python3 python/test_biogreen.py
# or
npm run test:python
```

## Desktop (Tauri v2)

Requires [Rust](https://rustup.rs/) and platform-native build tooling.

```bash
npm run tauri:dev
npm run tauri:build
```

CI releases are triggered by pushing a tag matching `v*` (see `.github/workflows/release.yml`).

## Project layout

```
src/                 Web UI (types, criteria config, calculator, components)
src-tauri/           Tauri v2 desktop shell
python/              Zero-dependency reference engine + tests
.github/workflows/   Windows + macOS release matrix
```
