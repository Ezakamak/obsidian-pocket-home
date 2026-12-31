# Pocket Home

A home screen for your Obsidian vault, made for the phone. A mountain landscape follows the real weather and time of day; glass cards on top show today's plan, habits, spending, notes, news, matches and buses.

The interface is in Turkish for now. English is planned.

**This is an early test version.** Try it in a vault you have a backup of.

## Install with BRAT

1. Install *BRAT* from Obsidian's community plugins and turn it on.
2. In BRAT choose *Add beta plugin* and enter `Ezakamak/obsidian-pocket-home`.
3. Turn on *Pocket Home* under community plugins, then run the command *Pocket Home: Aç*.

## What it writes

Everything goes into plain Markdown, in the daily note that Obsidian's own *Daily notes* settings point to:

```markdown
## Plan
- [ ] 18:00 Fizik testini bitir

## Harcama
- Market: 125,50 TL

## Alışkanlık
- [x] Su
```

Mood is stored as `mood` in the note's properties. Only the line you act on is changed. Tasks are read from anywhere in the note. Lines such as `question :: answer` become flashcards.

Layout, chosen tools and small tool data (timetable, score board, subscriptions and so on) are kept in the plugin's `data.json`.

## Special days

The plan has a month view. Holidays of the countries you choose are marked (red: public holiday, yellow: other), and every day lists what is celebrated around the world. Holiday data covers 207 countries from 2026 to 2036 and works offline.

## What it sends

Nothing is sent until you turn the matching part on.

| Part | Service | What it receives |
| --- | --- | --- |
| Weather, city search | open-meteo.com | The city name you search; coordinates rounded to two decimals |
| Buses (Ankara) | egocptsrvand.ego.gov.tr | Stop and line number |
| News | The RSS addresses you add | A plain request |
| Matches | site.api.espn.com | League and date |
| Currency, gold | tcmb.gov.tr, api.gold-api.com | A plain request |
| Dictionary | sozluk.gov.tr | The word you look up |

The bus, match and dictionary services are unofficial and may change without notice. There is no telemetry.

## Development

```
npm install
npm run check   # types
npm test        # note parsing and network readers
npm run build   # main.js and styles.css
```

`node test/tarayici/kur.mjs` followed by the scripts in the same folder runs the plugin in a browser against a small in-memory vault (needs Playwright).

## Credits

Landscape rendered from NASA SRTM elevation data with CC0 assets from Poly Haven. Moon texture: NASA. Weather data by Open-Meteo, CC BY 4.0. QR codes: qrcode-generator (MIT). Holiday data (`src/veri/gunler.json`) is generated from [date-holidays](https://github.com/commenthol/date-holidays), CC BY-SA 4.0, with some names translated; that file is under the same licence.
