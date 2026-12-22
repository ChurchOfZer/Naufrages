# Naufrages

Public debt, taxes, spending, public employees, legislation and inflation, year by year from 1974 to 2025, for fifteen countries and Québec. The pages are in French.

Live at **https://www.libertarien.net/Naufrages/**

## What is where

| Path | What it is |
| --- | --- |
| `index.html` | The master page, NAUFRAGES, with a link and a small chart for each country. |
| `<Country>/index.html` | The country page: interactive charts, the full data table, definitions and sources. One self-contained file, no build step. |
| `<Country>/export/` | The same charts as images (`site-1600x900`, `site-svg`, `reseaux-1080x1350`, `apercu-lien-1200x630`), the data as CSV, a standalone copy of the page and texts for social media. |
| `tools/clocks.mjs` | Writes the debt clock, the law clock and the link to the master page into every country page. |
| `.htaccess` | HTTPS, caching, and keeps libertarien.net's single-page fallback away from `/Naufrages/`. |

The figures come from official and international sources (national statistics offices, OECD, IMF, World Bank and others), listed at the bottom of each page with the gaps and breaks in each series.

## The two clocks

The counters at the top of each country page are estimates that run in the browser; no live source exists. Debt is the last known amount plus last year’s increase, spread over each second. Laws are the average of the last three known years, spread over the current year. Argentina has no debt clock and Portugal no law clock, for lack of usable data.

Run this after adding a year to the CSV files, or after regenerating a page:

```
node tools/clocks.mjs
```

## Publishing

The files go as they are to `public_html/Naufrages/` on the server, without `.git`, `.gitattributes`, `tools/` and this README.
