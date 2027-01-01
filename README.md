# Naufrages

Public debt, taxes, spending, public employees, legislation, inflation, unemployment, immigration, crime, pay of office holders, political colour, army, police and foreign aid, year by year from 1974 to 2025, for 197 countries. Québec has a page of the same kind, listed with North America. The pages are in French.

Live at **https://www.libertarien.net/Naufrages/**

## What is where

| Path | What it is |
| --- | --- |
| `index.html` | The master page, NAUFRAGES: a world map and a map of Europe with a link to each country, the list of the debts that are falling, then one tile per country with its flag, a small chart (debt, public spending, GDP) with the line of governments below it, the debt/GDP ratio, inflation, unemployment, tax freedom day and a live debt clock. One menu sorts the tiles by any of 34 figures, in either direction, another converts all the clocks, and one button downloads every page as PDF in a ZIP file. Written by `tools/master.mjs`. |
| `<Country>/index.html` | The country page: interactive charts, a currency menu, a PDF button, the full data table, definitions and sources. Apart from the flag, the currency menu and the PDF button it is one self-contained file, with no build step. |
| `<Country>/export/` | The same charts as images (`site-1600x900`, `site-svg`, `reseaux-1080x1350`, `apercu-lien-1200x630`), the data as CSV, a standalone copy of the page and texts for social media. The charts added by `tools/panels.mjs` are in the CSV and the standalone copy, not in the images. |
| `naufrage.webp` | The sinking liner behind the introduction of the main page, supplied by the site's owner and converted from their PNG (not in Git). `naufrage-en.webp` is the same with “Quick! Vote!” on the posters, for the English page. |
| `apercu.jpg` | The picture social networks show under a link to the main page: its title over the liner. `apercu.png` is the older one, kept for links already shared. |
| `devises.js` | The currency menu and its exchange rates, shared by all pages. Without it, pages still work in their own currency. |
| `pdf.js` | Makes the PDF files in the visitor’s browser, when a PDF button is used. |
| `/partager.js` | The row « Partager » of the main page. The file is not here: it is `V2/web/public/partager.js`, shared by the whole site. |
| `polices/` | The fonts embedded in the PDF files, Inter and Source Serif 4, cut down to the characters needed, and those of the top bar, IBM Plex Sans and Bricolage Grotesque (SIL Open Font License, see `polices/LICENCE.txt`). |
| `drapeaux/` | One flag per page, in its real proportions, from [country-flags](https://github.com/hampusborgos/country-flags) and Wikimedia Commons (public domain). |
| `tools/rates.mjs` | Downloads the exchange rates into `devises.js`. |
| `tools/update.mjs` | Finds newer debt and inflation figures (IMF, AMECO, World Bank) and lists the ones to look up by hand. |
| `tools/latest.json` | Figures newer than the charts, for the clocks and the tiles only. Absent until there are some. |
| `tools/clocks.mjs` | Writes the preview for social networks (headline and `comparaison-lien.png` of the page), the flag, the crown, the PDF button, the debt clock, the debt/GDP ratio, the law clock, the immigration counter, the line of governments and chambers, the currency menu and the link to the master page into every country page. |
| `tools/currency.mjs` | The flag and currency part of `clocks.mjs`, with the currency of each page. |
| `tools/quick.mjs` | Makes `naufrage-en.webp` from the owner's PNG: replaces « VITE » with « QUICK » on the posters. Then run `en/build.mjs`, `preview.mjs en` and `en/build.mjs` again. |
| `tools/preview.mjs` | Takes `apercu.jpg` with Edge or Chrome (`en` for the English one). Run it, then `master.mjs`, after a change to the title, the line under it or `naufrage.webp`. |
| `tools/regimes.mjs` | Which countries get a crown. |
| `tools/countries.mjs` | ISO code of each page, and where its debt comes from. |
| `tools/figures.mjs` | Downloads unemployment, taxes, army, police and aid into `tools/figures.json`. |
| `tools/rules.mjs` | Gathers economic freedom, rules on products (WTO), labour texts (ILO), property tax and professional orders into `tools/rules.json`. The header says which files to fetch by hand. |
| `tools/recherche.mjs` | Search field of the three main pages. |
| `tools/police.mjs` | People and animals killed or injured by the police, typed by hand, with the source of each country. |
| `tools/politics.txt` | Party and left/right colour of each government and chamber since 1974. Edited by hand. |
| `tools/politics.mjs` | Reads `politics.txt` and draws the lines. |
| `tools/pay.txt` | Yearly pay of heads of state, ministers, members of parliament, regional presidents and senior officials, typed by hand with its source. |
| `tools/society.mjs` | Gathers immigration, crime and pay into `tools/society.json`. The header says which files to download. |
| `tools/social.mjs` | The charts and notes made from `society.json`, used by `panels.mjs`. |
| `tools/taxes.json` | Number of taxes per year, for every country, state, province and city. Written by `tools/taxes/assembler.mjs`. |
| `tools/taxes/complets.mjs` | Full counts, tax by tax, made by outside bodies: France, 29 other European countries, Argentina, Brazil, Australia, Japan, South Korea, Morocco and Nigeria. Typed in by hand, with their source. |
| `tools/taxes/quebec.mjs` | The levies paid in Quebec, named one by one with their sources; Canada and Montreal use it too. |
| `tools/taxes/provinces.mjs` | The same named list for Ontario, British Columbia and Alberta. |
| `tools/taxes/obligations.mjs` | Permits, fees, mandatory procedures and written obligations, with their sources; `demarches.json` holds the World Bank counts (Doing Business, last year published). Kept apart from the taxes, since one payment can be in both lists. |
| `tools/taxes/texte.mjs` | The figure, chart and note on the number of taxes, for the three kinds of pages. |
| `tools/panels.mjs` | Adds the charts made from `figures.json`, `rules.json`, `society.json` and `police.mjs`, their notes and their CSV columns to every country page. |
| `tools/master.mjs` | Writes the master page from the country pages. |
| `tools/map.json` | Outlines of the two maps, drawn from [Natural Earth](https://www.naturalearthdata.com/) (public domain). Crimea is drawn as part of Ukraine and Somaliland as part of Somalia; Kashmir is divided along the line of control. |
| `.htaccess` | HTTPS, caching, and keeps libertarien.net's single-page fallback away from `/Naufrages/`. |

The figures come from official and international sources (national statistics offices, OECD, IMF, World Bank and others), listed at the bottom of each page with the gaps and breaks in each series.

## The two clocks

The counters at the top of each country page, and in the tiles of the master page, are estimates that run in the browser; no live source exists. Debt is the last known amount plus last year’s increase, spread over each second. Laws are the average of the last three known years, spread over the current year. Some countries lack usable data: Argentina, Cuba, Eritrea, Greenland, Syria, Venezuela, Yemen and Zimbabwe have no debt clock, Monaco has no debt, and 155 pages have no law clock. The immigration counter spreads the last known year over the current one: arrivals where the OECD, Eurostat or Statistics Canada count them, net migration (UN) elsewhere. The notes of each page say why. Counters that go up are red, those that go down green.

Below the debt clock, the debt is given as a share of GDP: the last known year, and the year before. The master page sorts by the same figures. For debt it converts them to dollars at the latest rate; countries without a recent figure come last, in either direction. Inflation is that of the last full year.

Once a year is over and its figures are published, for example those of 2026:

```
node tools/update.mjs 2026            # shows what it found, what looks odd and what is missing
node tools/update.mjs 2026 --write    # saves it in tools/latest.json
```

The missing debts and all law counts are typed into `tools/latest.json` by hand, for example:

```
"Allemagne": {
 "debt": { "2025": 2662240000000, "2026": 2790000000000 },
 "ratio": { "2025": 58.8, "2026": 60.1 },
 "laws": { "Lois fédérales : Lois (nombre)": { "2026": 95 }, "Règlements fédéraux : Règlements (nombre)": { "2026": 240 } }
}
```

Amounts are in full units of the currency of the page, and both years of a debt come from the same release. `note` replaces the remark of `clocks.mjs` about the clocks. The charts, tables and CSV files do not change; once a page is regenerated with the new year, its entry is ignored.

Then, and after regenerating a page:

```
node tools/figures.mjs     # newer unemployment, army, police and aid figures
node tools/rules.mjs --cache <dir>   # newer economic freedom, product rules and property tax
node tools/society.mjs <dir>         # newer immigration, crime and pay
node tools/clocks.mjs      # before panels.mjs: it prepares a regenerated page
node tools/panels.mjs
node tools/master.mjs
```

## Unemployment, taxes, army, police and aid

`tools/figures.mjs` downloads these figures for all pages, `tools/panels.mjs` turns them into charts. The charts end in 2025; the tiles of the master page use the last year known since 2015, and name it when it is not the usual one.

| Figure | Source |
| --- | --- |
| Unemployment | Model estimates of the ILO (World Bank) since 1991; national figures from the IMF, the World Bank and Statistics Canada |
| Taxes and social contributions | The OECD series already on the page; elsewhere the IMF’s World Revenue Longitudinal Data, and Taiwan’s finance ministry |
| Military spending | SIPRI, through Our World in Data |
| Police spending | IMF and OECD spending by function, Eurostat, the US Bureau of Economic Analysis, Statistics Canada |
| Armed forces | IISS, through the World Bank. The series ends in 2020 |
| Police officers | UNODC, Eurostat, the UK Home Office, Statistics Canada |
| Foreign aid | OECD, net official development assistance, received and given |

Things to know:

- Tax freedom day is all public spending, deficit included, as a share of GDP laid out on a year of 365 days. A second curve counts the taxes alone. Costa Rica and Taiwan publish a spending total below their taxes, so only their taxes and contributions count (`PARTIAL` in `tools/panels.mjs`, which stops if another country falls into this case).
- For the taxes, the Cayman Islands and Monaco only publish total receipts. For some countries social contributions are missing; the page and the master page say so.
- SIPRI’s shares for Belarus, as republished by the World Bank and Our World in Data, are those of Georgia four years off. They are recomputed here from the amounts in roubles. `figures.mjs` reports any other series that two countries share.
- About 40 countries publish no recent figure on police spending, and as many no recent number of police officers. Countries do not all count the same forces.

## Immigration, crime, pay and politics

| Figure | Source |
| --- | --- |
| Arrivals | OECD, Eurostat, Statistics Canada: 48 pages |
| Net migration, people born abroad | UN, through the World Bank and Our World in Data |
| Homicides, violence, thefts | UNODC, Eurostat, World Bank, Statistics Canada, for 100,000 inhabitants |
| Pay of members of parliament | Inter-Parliamentary Union, since 2013 |
| Average pay of public employees | ILO, Eurostat |
| Pay of ministers, regional presidents, senior officials | National sources in `tools/pay.txt`, for a few countries only |
| Left and right | ParlGov, V-Party (V-Dem; also for Canada, so that it is on the same scale as the United States), and common usage by hand elsewhere |

Things to know:

- A government takes the colour of the party of its head, or of the head of state where he or she leads it. Red over blue: left and right together. Grey: army, monarchy, technicians or a single party without orientation. The thresholds are at the top of `tools/politics.txt`.
- To record a change of government, add `; <date> <code> <name>` to the line of the country in `tools/politics.txt`, then run `clocks.mjs`, `panels.mjs` and `master.mjs`.
- Recorded crime depends on what victims report and on the definitions of each country. Homicides compare best.
- The pay of a country is left out when the source gives an amount that cannot be right against GDP per head.
- Liberia’s page is in US dollars, as its budget and the IMF figures are. Eritrea’s figures stop in 2019, Syria’s in 2010 and Greenland’s in 2023: their constant amounts are in money of that year. Greenland’s come from Statistics Greenland. The Vatican publishes too little for a page, and neither the IMF nor the World Bank has any figure for North Korea. Dependent territories have no page, except Greenland and the Cayman Islands.
- El Salvador, the Marshall Islands, Micronesia and Palau are in US dollars, Kiribati, Nauru and Tuvalu in Australian dollars: these are the currencies used there.

## Currencies

Each page opens in its national currency and can be converted into 126 others. Somalia’s national figures are kept in US dollars, so that page opens in dollars. The Argentine and Cuban pesos, the Iranian and Yemeni rials, the Lebanese, Sudanese, South Sudanese and Syrian pounds, the bolivar, the ZiG, the kwanza, the Congolese franc and the Surinamese dollar are too unstable to compare other countries with, and are only offered on their own page.

- Amounts "of 2025" use the average rate of 2025; current amounts use the average rate of each year; the debt clocks use the latest rate, whose date is shown. The published rate of the Sudanese pound is a fiction: its clock uses the average rate of 2025.
- Yearly rates come from the IMF (GDP in national currency divided by GDP in dollars), the World Bank and Eurostat. Where the official rate was a fiction, the World Bank’s corrected rate replaces it. Iraq has no usable rate from 1991 to 1999. Cuba is typed in by hand: 1 peso = 1 dollar until 2020, the official rate, then the rates behind the GDP in dollars of the CEPAL.
- The latest rates come from [exchange-api](https://github.com/fawazahmed0/exchange-api) (public domain). They are a snapshot: to refresh them, run

```
node tools/rates.mjs
node tools/clocks.mjs
node tools/panels.mjs
node tools/master.mjs
```

and publish `devises.js` with the pages.

## Rules, property tax and police

- South Africa raised its GDP in October 2026, from 2018 onwards: its ratios are recomputed. Taxes of Pakistan and Somalia come from the OECD.
- The counters of product rules and labour texts extend the last known total at the pace of the last years. Where the total does not rise steadily, the page shows it without a counter.
- An average property tax rate (tax divided by the value of housing) is only given where the statistical office publishes the value of dwellings; elsewhere the page shows the share of GDP.
- Economic freedom: two indices with nearly the same name, both named on the pages. Fraser Institute, 0 to 10, two years late, drawn as a chart; Heritage Foundation, 0 to 100, typed by hand in `HERITAGE` (`tools/rules.mjs`) from the first page of its yearly report.
- Killings by the police: national sources first, then the worldwide count of 2021 (Small Arms Survey). Its zeros mostly mean “not published” and are left out.

## Crowns

A crown marks the countries that are not democracies: the "electoral autocracies" and "closed autocracies" of [Regimes of the World](https://ourworldindata.org/grapher/political-regime) (V-Dem Institute, year 2025). Andorra, Brunei, the Cayman Islands, Greenland, Liechtenstein, Monaco and San Marino are not rated there and have no crown.

## PDF files

Nothing is stored on the server: `pdf.js` loads the page in a hidden frame, stops its counters at the moment of the click, and turns text and charts into a vector PDF in the currency, unit and year shown on screen. The ZIP file holds one PDF per page and four summary tables, in the order and currency chosen on the master page. The North America and Cities pages have the same button: their ZIP file holds the PDF of each of their pages and one summary table. This needs a web server: it does not work on pages opened from the disk.

## North America and Cities

Two separate sets of simpler pages, reached by the switch at the top of the master page: `Amerique-du-Nord/` (US states, Canadian provinces and territories, Mexican states) and `Villes/` (152 cities, by country). They are never mixed with the countries.

```
node tools/local/gen.mjs
node tools/local/villes.mjs
node tools/master.mjs
node tools/local/portails.mjs
node tools/retour.mjs
```

- The data are in `tools/local/*.json`. The scripts that fetched them are kept beside, for reference: they expect a working folder with the raw files.
- Governors and premiers are in `tools/local/polloc.mjs`, mayors and their pay in `tools/local/villes.mjs` and, for the 60 cities added in December 2026, in `tools/local/villes-plus.mjs` (with Hamburg, Cologne, Frankfurt, Nuuk and seven capitals of Africa and South America, added last), with the texts and sources of each city. The 44 US cities added after them (one per state) are in `tools/local/villes-us.mjs`; their Census figures are extracted by `tools/local/villes/us-*.mjs`, which also leaves out the years that are zero, copied or clearly incomplete in the source.
- The figures of Warsaw, Kraków and Wrocław are built by `tools/local/villes/pologne.mjs` (Statistics Poland, annual reports of the cities, Atlas Polityczny for 2025). Warsaw’s debt for 2020 was not found, nor any homicide series by city.
- Public spending missing until then for 11 cities (Madrid, Barcelona, Valencia, Amsterdam, Rotterdam, Berlin, Bogotá, Helsinki, Espoo, Abuja, Nuuk), and the figures of Melbourne, Adelaide, Liège and Charleroi, are built by `tools/local/villes/depenses-manquantes.mjs`, with their sources in comments. Its argument is a CSV drawn from the CONPREL databases of the Spanish Ministry of Finance. Dutch cities are indexed on 2017, when the accounting rules changed; their debt by city stops in 2014 and has its own chart only.
- `tools/retour.mjs` puts the link back to the category in the header of every page (“← Toutes les villes”, “← Toute l’Amérique du Nord”, “← Tous les pays”). It can be run any number of times, after the other generators and before the English version.
- `tools/local/compteur.mjs` writes the debt counter of these pages: latest known debt, plus the median yearly change of the last five known years, spread over each second. It stands still when the latest figure is older than 2021 or when the debt would soon reach zero, and says so when no figure was found. Mexican states only publish what they pay to creditors: their counter shows that instead.
- `tools/ecrire.mjs` writes a file and tries again for five seconds when Windows locks it.
- Apart from these counters, nothing is estimated. A city needs at least four years of data. The cities still missing are listed at the bottom of the Cities page (`tools/local/portails.mjs`). French cities stop in 2017, except their debt, taken up to 2025 from the Journal du Net (same ministry; 2000–2017 checked identical), Portuguese ones in 2020, Finnish ones in 2022; Moscow and Saint Petersburg come from the Russian Wikipedia and could not be checked at the source.

## Number of taxes

A tax counts as one, whatever its size, in each year in which it brings in money. Customs and excise duties are counted, and so are social contributions where the source gives them (one scheme counts as one; not in the European list nor the IMF types); fines, refunds and transfers between administrations are not. `tools/taxes/` holds the scripts, which expect a working folder with the raw files:

- Countries (`pays.mjs`): National Tax List of the European Commission, OECD Revenue Statistics (detailed national lists), otherwise the IMF, which only gives types of tax. Greenland: Statistics Greenland. Taiwan: list of its Ministry of Finance, one year only. No list was found for Libya, Djibouti, Eritrea, Brunei, Syria, Turkmenistan, Haiti, the Cayman Islands and Monaco.
- These lists often group several small taxes on one line, so the pages say “at least”. Where a body has counted the taxes one by one (`complets.mjs`), that number is shown instead; it includes social contributions, except in Japan and South Korea. For Europe it comes from one study of 31 countries by Tax Policy Associates (2024). Counts made with other rules (Hungary 52, Italy 288, Greece 104, DR Congo 695) are only quoted on the page. Quebec, Ontario, British Columbia and Alberta have their own lists, checked tax by tax, federal taxes included (permits and fees are counted separately; eco-fees and abolished taxes are left out); Canada shows Quebec's list plus the levies found only in other provinces. States, provinces and cities say “at least” too. For Canada, the United States and Mexico the page also gives the total when the taxes of each province or state are counted separately. The curve still follows the official lists, except in the United Kingdom, where the full count exists for each year.
- A vague name such as “Other taxes” counts once in each category of the list, not once for the whole country.
- States and provinces: Census Bureau (26 types), Statistics Canada 36-10-0450, INEGI.
- Cities: Census Bureau from 2007, accounts of French municipalities 2010–2017 (class 73 and 1022x of the M14 chart of accounts), Siconfi from 2019, CBS. Canadian cities show the municipalities of their province, the others the local taxes of their country (OECD). Nothing for Accra, Abuja, Bombay, Buenos Aires, Moscow, Nuuk and Saint Petersburg.
- A jump of at least 5 taxes and 30 % means that the source changed its level of detail: the curve starts after it. A sharp fall in the last years (incomplete figures) is removed.
- The numbers are not comparable between countries, so the tiles show them but the main pages do not sort by them.

## English version

`en/` holds the English copy of every page. It is entirely generated: never edit it. The French pages are the source, and one command, run last after any other tool, rewrites the English pages and the Fr/En switch of the French ones:

```
node tools/en/build.mjs            # add --check to write nothing
```

The English name of the site is SHIPWRECKS; the addresses keep `Naufrages`.

The switch is a plain link between the two copies of the same page. All links stay in the language being read, so the choice made on the main page follows the reader.

- `tools/en/phrases.txt`: pairs of sentences, French then English. `#` stands for a number and `<a*>` for a link. If the command lists an untranslated sentence, add its pair there.
- `tools/en/names.mjs`: countries, places, currencies, parties and people. `tools/en/scripts.mjs`: replacements in `devises.js` and `pdf.js`; the command stops if one is no longer found.
- Figures are never translated by hand: they come from the French page, with English separators and the currency sign first.
- The picture for social networks: `node tools/preview.mjs en`, then the command above.
- The top bar, on every page, is the one of libertarien.net: `/barre`, from the MDL project (`web/barre.js`, links in `web/menu.json`). Nothing to change here when the menu changes. Its Fr/En switch replaces the one of the pages, which it hides. Opened from the disk, the pages have no bar.

## Publishing

The files go as they are to `public_html/Naufrages/` on the server, without `.git`, `.gitattributes`, `tools/` and this README.
