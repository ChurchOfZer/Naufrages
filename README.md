# Naufrages

Public debt, taxes, spending, public employees, legislation and inflation, year by year from 1974 to 2025, for 96 countries and Québec. The pages are in French.

Live at **https://www.libertarien.net/Naufrages/**

## What is where

| Path | What it is |
| --- | --- |
| `index.html` | The master page, NAUFRAGES: a world map and a map of Europe with a link to each country, then one tile per country with its flag, a small chart, the debt/GDP ratio, inflation and a live debt clock. Buttons sort the tiles by debt, debt/GDP or inflation, a menu converts all the clocks, and one button downloads every page as PDF in a ZIP file. Written by `tools/master.mjs`. |
| `<Country>/index.html` | The country page: interactive charts, a currency menu, a PDF button, the full data table, definitions and sources. Apart from the flag, the currency menu and the PDF button it is one self-contained file, with no build step. |
| `<Country>/export/` | The same charts as images (`site-1600x900`, `site-svg`, `reseaux-1080x1350`, `apercu-lien-1200x630`), the data as CSV, a standalone copy of the page and texts for social media. |
| `devises.js` | The currency menu and its exchange rates, shared by all pages. Without it, pages still work in their own currency. |
| `pdf.js` | Makes the PDF files in the visitor’s browser, when a PDF button is used. |
| `polices/` | The fonts embedded in the PDF files: Inter and Source Serif 4, cut down to the characters needed (SIL Open Font License, see `polices/LICENCE.txt`). |
| `drapeaux/` | One flag per page, in its real proportions, from [country-flags](https://github.com/hampusborgos/country-flags) and Wikimedia Commons (public domain). |
| `tools/rates.mjs` | Downloads the exchange rates into `devises.js`. |
| `tools/clocks.mjs` | Writes the flag, the crown, the PDF button, the debt clock, the debt/GDP ratio, the law clock, the currency menu and the link to the master page into every country page. |
| `tools/currency.mjs` | The flag and currency part of `clocks.mjs`, with the currency of each page. |
| `tools/regimes.mjs` | Which countries get a crown. |
| `tools/master.mjs` | Writes the master page from the country pages. |
| `tools/map.json` | Outlines of the two maps, drawn from [Natural Earth](https://www.naturalearthdata.com/) (public domain). Crimea is drawn as part of Ukraine and Somaliland as part of Somalia; Kashmir is divided along the line of control. |
| `.htaccess` | HTTPS, caching, and keeps libertarien.net's single-page fallback away from `/Naufrages/`. |

The figures come from official and international sources (national statistics offices, OECD, IMF, World Bank and others), listed at the bottom of each page with the gaps and breaks in each series.

## The two clocks

The counters at the top of each country page, and in the tiles of the master page, are estimates that run in the browser; no live source exists. Debt is the last known amount plus last year’s increase, spread over each second. Laws are the average of the last three known years, spread over the current year. Some countries lack usable data: Argentina, Venezuela, Yemen and Zimbabwe have no debt clock, Monaco has no debt, and 55 pages have no law clock. The notes of each page say why.

Below the debt clock, the debt is given as a share of GDP: the last known year, and the year before. The master page sorts by the same figures. For debt it converts them to dollars at the latest rate; countries without a recent figure come last. Inflation is that of the last full year.

Run this after adding a year to the CSV files, or after regenerating a page:

```
node tools/clocks.mjs
node tools/master.mjs
```

## Currencies

Each page opens in its national currency and can be converted into 65 or 66 others. Somalia’s national figures are kept in US dollars, so that page opens in dollars. The Argentine peso, the Iranian rial, the Lebanese pound, the Yemeni rial, the bolivar and the ZiG are too unstable to compare other countries with, and are only offered on their own page.

- Amounts "of 2025" use the average rate of 2025; current amounts use the average rate of each year; the debt clocks use the latest rate, whose date is shown.
- Yearly rates come from the IMF (GDP in national currency divided by GDP in dollars), the World Bank and Eurostat. Where the official rate was a fiction, the World Bank’s corrected rate replaces it. Iraq has no usable rate from 1991 to 1999.
- The latest rates come from [exchange-api](https://github.com/fawazahmed0/exchange-api) (public domain). They are a snapshot: to refresh them, run

```
node tools/rates.mjs
node tools/clocks.mjs
node tools/master.mjs
```

and publish `devises.js` with the pages.

## Crowns

A crown marks the countries that are not democracies: the "electoral autocracies" and "closed autocracies" of [Regimes of the World](https://ourworldindata.org/grapher/political-regime) (V-Dem Institute, year 2025). Andorra, the Cayman Islands, Liechtenstein and Monaco are not rated there and have no crown.

## PDF files

Nothing is stored on the server: `pdf.js` loads the page in a hidden frame, stops its counters at the moment of the click, and turns text and charts into a vector PDF in the currency, unit and year shown on screen. The ZIP file holds one PDF per page and a summary table, in the order and currency chosen on the master page. This needs a web server: it does not work on pages opened from the disk.

## Publishing

The files go as they are to `public_html/Naufrages/` on the server, without `.git`, `.gitattributes`, `tools/` and this README.
