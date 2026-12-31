# Pocket Home

A home screen for your Obsidian vault, made for the phone, upright or sideways. A real mountain photograph follows the weather and time of day where you are; glass cards on top show the forecast, today's plan, lists, habits, spending, notes, news, matches and buses.

The interface is in English and Turkish. It follows Obsidian's language; you can change it under *Settings → Pocket Home → Language*.

**This is an early test version.** Try it in a vault you have a backup of.

## Install with BRAT

1. Install *BRAT* from Obsidian's community plugins and turn it on.
2. In BRAT choose *Add beta plugin* and enter `Ezakamak/obsidian-pocket-home`.
3. Turn on *Pocket Home* under community plugins, then run the command *Pocket Home: Open*.

Long-press a folder in the file list and choose *Pocket Home shortcut* to put an entry there that opens this screen. It is an empty file named `Pocket Home.home`.

### Matching theme

*Settings → Pocket Home → Matching theme → Install* gives the rest of Obsidian the colours and corners of the home screen, in dark and light. It writes `theme.css` and `manifest.json` to your vault's `themes/Pocket Home` folder and selects the theme. The theme makes no network requests and also works without the plugin.

## Quick add

Type a line and it becomes a task, an expense or a note. Days, dates and times are understood in Turkish and English: `friday 6pm gym`, `3 january exam`, `lunch 12.50 eur`, `note: idea`, `salı 15:00 dişçi`, `akşam 8'de maç`.

## What it writes

Everything goes into plain Markdown, in the daily note that Obsidian's own *Daily notes* settings point to:

```markdown
## Plan
- [ ] 18:00 Finish the physics test

## Spending
- Groceries: 12.50 EUR

## Habits
- [x] Water
```

In Turkish the headings are *Harcama* and *Alışkanlık*; whichever heading a note already has is kept. Each list is a note of its own in the `Lists` folder, with one `- [ ]` line per item. Amounts such as `85 TL` at the end of a line are added up.

Mood is stored as `mood` in the note's properties. Only the line you act on is changed. Tasks are read from anywhere in the note. Lines such as `question :: answer` become flashcards.

Layout, chosen tools and small tool data (score board, timers, chess position and so on) are kept in the plugin's `data.json`.

## Tools

Tools are off until you add them under *Tools*: lists, converter (about 150 currencies, gold, length, weight, temperature and more), clock (timer, stopwatch, pomodoro), instrument tuner, dice, chess, flashcards, score board, dictionary, metronome, calculator, QR code, habits, spending, matches, albums and Ankara buses.

Dice fall onto the screen as 3D objects. The result is read from the face that lands on top; it is not chosen beforehand. The timer only rings while Obsidian is open on the screen; a plugin cannot wake the phone.

The tuner covers bağlama (five tunings), guitar, ukulele, bass, violin and a chromatic mode. It needs microphone permission; the sound is analysed on the phone, never recorded or sent, and the microphone is released when you leave the screen.

The Moon box in the forecast shows the current phase; the hourly icons use a plain full Moon.

## Special days

The plan has a month view. Holidays of the countries you choose are marked (red: public holiday, yellow: other), and every day lists what is celebrated around the world. Holiday data covers 207 countries from 2026 to 2036 and works offline.

## Chess

Turn on *Chess* under Tools. It has a board with Stockfish analysis, a game review, a bot with an approximate strength from 400 to 3190 (you can set one premove while it thinks), a position editor and a two-player clock and a 3D table outdoors. The engine runs on the phone; nothing is sent. Finished games can be saved as a note in the `Chess` folder. Use analysis for finished games only, not during a live game elsewhere.

## What it sends

Nothing is sent until you turn the matching part on.

| Part | Service | What it receives |
| --- | --- | --- |
| Weather, city search | open-meteo.com | The city name you search; coordinates rounded to two decimals |
| Buses (Ankara) | egocptsrvand.ego.gov.tr | Stop and line number |
| News | The sources you choose, and the image addresses in their feeds | A plain request |
| Matches | site.api.espn.com, site.web.api.espn.com; club logos are shown from a.espncdn.com | League and date |
| Currency, gold | tcmb.gov.tr, api.gold-api.com, cdn.jsdelivr.net | A plain request |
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

`goz.cjs` draws chosen screens with sample data for a look by eye, for example `node test/tarayici/goz.cjs 20 0 ana yatay:arac:skor`.

## Licence

GNU General Public License v3.0. The chess engine is GPL software, so the whole plugin is distributed under the same licence. See [NOTICE.md](NOTICE.md) for third-party work.

Weather data by [Open-Meteo](https://open-meteo.com), CC BY 4.0.
