# Pocket Home

A home screen for your Obsidian vault, made for the phone, upright or sideways. A real mountain photograph follows the weather and time of day where you are; glass cards on top show the forecast, today's plan, lists, habits, spending, notes, news, matches, buses, prayer times, cinema and more.

The sky moves gently: clouds drift and stars twinkle; the land is the photograph itself. It pauses while a panel is open, respects *Reduce Motion*, and can be turned off with *Moving background* in the plugin's settings.

The interface is in English and Turkish. It follows Obsidian's language; you can change it under *Settings → Pocket Home → Language*.

## Install

1. In Obsidian open *Settings → Community plugins → Browse* and search for *Pocket Home*, or use [its page in the community directory](https://community.obsidian.md/plugins/pocket-home).
2. Install it and turn it on.
3. Run the command *Pocket Home: Open*.

Pocket Home is young. Keep a backup of your vault, as you should with any plugin that writes to your notes.

Long-press a folder in the file list and choose *Pocket Home shortcut* to put an entry there that opens this screen. It is an empty file named `Pocket Home.home`.

### Matching theme

*Settings → Pocket Home → Matching theme → Install* gives the rest of Obsidian the colours and corners of the home screen, in dark and light. It writes `theme.css` and `manifest.json` to your vault's `themes/Pocket Home` folder and selects the theme. The theme makes no network requests and also works without the plugin.

## Quick add

Type a line and it becomes a task, an expense or a note. Days, dates and times are understood in Turkish and English: `friday 6pm gym`, `3 january exam`, `lunch 12.50 eur`, `note: idea`, `salı 15:00 dişçi`, `akşam 8'de maç`.

## What it writes

Everything goes into plain Markdown, in the daily note that Obsidian's own *Daily notes* settings point to. If the Periodic Notes plugin manages your daily notes, its folder, format and template are used instead:

```markdown
## Plan
- [ ] 18:00 Finish the physics test

## Spending
- Groceries: 12.50 EUR

## Habits
- [x] Water
```

In Turkish the headings are *Harcama* and *Alışkanlık*; whichever heading a note already has is kept. Each list is a note of its own in the `Lists` folder, with one `- [ ]` line per item. Amounts at the end of a line, such as `85 TL`, `$3.50` or `12 EUR`, are lined up on the right and added up, each currency separately.

Mood is stored as `mood` in the note's properties. Only the line you act on is changed. Tasks are read from anywhere in the note. Tasks from other notes are ticked in their own note; see [Tasks from your whole vault](#tasks-from-your-whole-vault). Lines such as `question :: answer` become flashcards; cards written for Spaced Repetition are read too (see [Works with](#works-with)).

Layout, chosen tools and small tool data (score board and its history, flashcard progress, shortcuts, recent timers and calculations, how often list items were added, chess position and so on) are kept in the plugin's `data.json`.

## Works with

None of these plugins is needed; each one is used only when it is there. Their own data is read but never rewritten.

- **Tasks, Dataview, Kanban, Reminder, Day Planner, TaskNotes and Full Calendar:** their dated tasks and events appear in the plan and the calendar; see [Task plugins](#task-plugins).
- **Any plugin with commands:** the *Shortcuts* tool puts commands on the home screen, for example a new Excalidraw drawing, QuickAdd, an Omnisearch search or a Git sync. A command runs only when you tap it.
- **Periodic Notes:** daily notes are found and created with its folder, format (subfolders such as `YYYY/MM/YYYY-MM-DD` included) and template.
- **Templater:** `<% %>` commands in your daily note template, and its folder templates, run before Pocket Home adds its line.
- **Spaced Repetition:** `question::answer`, `question:::answer` (both directions) and cards with a `?` or `??` line become flashcards, with your own separators if you changed them. This happens only in the notes that plugin reads: those with its flashcard tag (`#flashcards` or your own) or its review comments, and every note if you turned folders into decks. Its comments stay as they are; progress in Pocket Home is kept separately.
- **Dataview:** fields such as `sleep:: 7` or `due:: 2027-01-05` are not taken for flashcards.
- **Excalidraw:** drawings appear among the recent notes with their name and, if the plugin exports an image next to the drawing, that image.
- **Kanban:** boards appear with their lanes and card counts. A board in the lists folder works as a list; new items go to its first lane.
- **Canvas and Bases** files appear among the recent notes and in folders, and open in their own view.

## Tasks from your whole vault

A task with a date appears on that day in the plan, the month view and the home screen card, whichever note it is in. In the plan, tap the circle to tick a task and tap its text to open its note at that line; a task of that day's own daily note, and a task on the home screen card, is ticked by tapping anywhere on its row. Tap again to undo. Unfinished tasks whose day has passed are gathered under today as *Overdue*. A task without a date stays in the daily note it was written in.

Only notes that have checkboxes are read, after the screen is drawn and a few at a time; a note is read again only when it changes. Code blocks, Excalidraw drawings, archived Kanban cards and template folders are skipped. Under *Settings → Pocket Home → Calendar and tasks* you can skip more folders, hide overdue tasks, or turn all of this off.

### Task plugins

None of these plugins is needed. When Tasks, Kanban, TaskNotes or Full Calendar is turned on, its settings are followed. The others are read in their default form.

| Plugin | What Pocket Home reads | What it writes |
| --- | --- | --- |
| Tasks | `📅` due, `⏳` scheduled, `🛫` start, `🔁`, priorities; the global filter and your own statuses | Ticks through the Tasks plugin itself, so done dates and the next date of a repeating task are right |
| Dataview | `[due:: 2027-02-03]`, `[scheduled:: …]` and the other task fields | The checkbox |
| Kanban | `@{2027-02-03}`, `@[[2027-02-03]]`, `@@{14:00}`, and a board's own triggers and date format | The checkbox |
| Reminder | `(@2027-02-03 14:00)`, `⏰ 2027-02-03 14:00`; not a date format of your own | The checkbox |
| Day Planner | `10:00 - 11:30` or `9.30-10.15` at the start of a task, unless it reads like an amount (`3.50-4.20 TL`) | The checkbox |
| TaskNotes | Task notes, from their properties | The status and the completion date |
| Full Calendar | Event notes in its calendar folders, single or repeating | Nothing; a tap opens the note |

A repeating task is never ticked here if its next date would be lost: its note opens instead, for example when the Tasks plugin is off, and always for repeating Reminder and TaskNotes tasks.

## Tools

Tools are off until you add them under *Tools*: shortcuts, lists, converter (about 150 currencies, gold, length, weight, temperature and more), clock (timer, stopwatch, pomodoro), instrument tuner, dice, chess, flashcards, score board, dictionary, metronome, calculator, QR code, habits, spending, matches, albums and buses.

- **Habits and spending** live in your daily notes: tick a ring to keep a streak and see the last five weeks at a glance; follow the month day by day with your top expenses, the difference from last month and what is left per day.
- **Buses** in Ankara, Izmir and Istanbul: type the number on your stop and pick your lines. You see the minutes left, the bus after that, and when to leave the house. Times that are planned rather than live are marked as such.
- **Lists** show progress and the remaining total, suggest what you add often, and let you swipe left to delete, with undo. The **score board** keeps the course of the game as a curve, with undo and an optional target.
- **Dictionary**, Turkish and English. Your last lookups stay on the device.
  - Turkish (TDK): part of speech, numbered meanings, example sentences with their authors, origin, compounds and idioms you can tap, and the English equivalents.
  - English: Turkish equivalents by part of speech, American and British pronunciation in IPA, irregular forms, definitions with examples, and synonyms. About 33,000 English and 38,000 Turkish headwords with their equivalents are inside the plugin, so this part also works without a connection, suggests close spellings and understands a Turkish word typed in the English box. The English definitions need a connection.
- **Shortcuts** run any Obsidian command, your other plugins' commands included, with one tap: up to eight round buttons on the home screen, the rest in the list. Rename, reorder and remove them as you like.
- **Flashcards** are a deck: flip, then swipe right if you knew it or left if you forgot. **QR code** makes codes for links, text and Wi-Fi; Wi-Fi names and passwords are never saved to the plugin's settings.
- **Calculator** with a live result and recent calculations. **Converter** with a 30 or 90-day exchange rate curve.
- **Metronome:** a pendulum in time with the sound, 2/4, 3/4, 4/4 or 6/8, and beats you can accent.

### Live info cards

These are tools too: off until you add them, each with a card for the home screen and a screen of its own. The last answer is kept on the device, so a card still shows something without a connection and says how old it is.

- **Prayer times** from Diyanet for Türkiye and abroad, with a countdown to the next prayer, a monthly table, the Hijri calendar and holy days, a Ramadan view that switches to iftar and suhoor by itself, and the qibla direction.
- **Duty pharmacy:** tonight's pharmacies in Türkiye by province and district, with address, call and map buttons, closing times, and distance from you if you allow location. The list can be incomplete, above all in Istanbul; the screen links to the pharmacists' chamber.
- **Fuel prices** in Türkiye: petrol, diesel and LPG in your province and at your brand, the change since yesterday, a four-week curve and the cost of filling your tank. These are the prices companies report to the regulator, not the pump price of one station.
- **Formula 1:** a countdown to the next session, the race weekend in your own time zone, circuit outlines, results from practice to the race, and the driver and team standings. No live timing.
- **Cinema:** what is on now and coming soon in Türkiye, with posters, ratings, age limits and trailers, plus showtimes and ticket links for the city you choose.
- **Free games:** what Epic Games gives away now, with the regular price and a countdown, what comes next once Epic has announced it, and the limited-time free assets on Fab.

Dice fall onto the screen as 3D objects. The result is read from the face that lands on top; it is not chosen beforehand. The timer only rings while Obsidian is open on the screen; a plugin cannot wake the phone.

The tuner covers bağlama (five tunings), guitar, ukulele, bass, violin and a chromatic mode. It needs microphone permission; the sound is analysed on the phone, never recorded or sent, and the microphone is released when you leave the screen.

The Moon box in the forecast shows the current phase; the hourly icons use a plain full Moon.

## Special days

The plan has a month view. Holidays of the countries you choose are marked (red: public holiday, yellow: other), and every day lists what is celebrated around the world. Holiday data covers 207 countries from 2026 to 2036 and works offline.

## Chess

Turn on *Chess* under Tools. It has a board with Stockfish analysis, a game review, a bot with an approximate strength from 400 to 3190 (you can set one premove while it thinks), a position editor and a two-player clock and a 3D table outdoors. The engine runs on the phone; nothing is sent. Finished games can be saved as a note in the `Chess` folder. Use analysis for finished games only, not during a live game elsewhere.

## What it sends

Pocket Home needs the network only to show live information: weather, news, matches, exchange rates, prayer times and so on. There is no server of its own; your device asks the services below directly. Nothing is sent until you turn the matching part on.

| Part | Service | What it receives |
| --- | --- | --- |
| Weather, city search | open-meteo.com | The city name you search; coordinates rounded to two decimals |
| Buses: Ankara | EGO (egocptsrvand.ego.gov.tr) | Stop and line number |
| Buses: Izmir | Open data service of Izmir Metropolitan Municipality (acikveriwapi.izmir.bel.tr) | Stop number |
| Buses: Istanbul | The website of IETT (iett.istanbul) | Stop number |
| News | The sources you choose, and the image addresses in their feeds | A plain request |
| Matches | site.api.espn.com, site.web.api.espn.com; club logos are shown from a.espncdn.com | League and date |
| Currency, gold | tcmb.gov.tr, api.gold-api.com, cdn.jsdelivr.net | A plain request |
| Currency: rate curve in the converter | api.frankfurter.dev | The two currency codes and a start date, at most once a day per pair. The amount you type is never sent |
| Dictionary: Turkish | sozluk.gov.tr | The word you look up. If it is not found, up to five close forms of it (for example its base form). Opening the Turkish side also loads TDK's daily examples, at most once a day |
| Dictionary: English definitions | freedictionaryapi.com | The word you look up on the English side; if the source does not know it with a capital letter, it is asked again in lower case. Words it recognises only as Turkish are not sent. Equivalents and spelling suggestions come from the list inside the plugin |
| Prayer times | namazvakitleri.diyanet.gov.tr | The number of the district you picked, and the country or province number if the place list has to come from there |
| Prayer times: place list, search and first fallback | ezanvakti.imsakiyem.com | The country and province numbers you open, the text you search for, and the district number and dates if Diyanet is slow or cannot be reached |
| Prayer times: second fallback | ezanvakti.emushaf.net | The district number, only if both services above fail |
| Prayer times: qibla and time zone | geocoding-api.open-meteo.com | The name of the place you picked, only if the place list has no reliable position for it |
| Duty pharmacy | nobetcieczane.org | The province you chose, as the page address. The district you pick and your location stay on the device |
| Duty pharmacy, only when you tap a link | Your pharmacists' chamber, turkiye.gov.tr, Google Maps or Apple Maps | Opens in the browser. The map link carries the pharmacy's name or coordinates, never your own position. For Istanbul and Yalova the chamber link carries the district number |
| Fuel prices | EPDK, the Turkish energy regulator (lisansws.epdk.gov.tr) | The code of the province you chose and a date |
| Formula 1 calendar | GitHub (raw.githubusercontent.com, sportstimes/f1); if that fails, cdn.jsdelivr.net | The season year and today's date (UTC) |
| Formula 1 results and standings | api.jolpi.ca | The season year, the round number and the plugin's name (`PocketHome (Obsidian plugin)`) |
| Formula 1 practice and sprint qualifying results | api.openf1.org | The dates of the race weekend and a session number, only when you open such a session |
| Cinema | m.sinemalar.com; posters are shown from cdn.sinemalar.com | The number of the film, cinema or city you open. The city is sent only after you choose one |
| Cinema: age rating, runtime, trailer | filmsiniflandirmapanel.ktb.gov.tr (Turkish Ministry of Culture and Tourism) | The title of the film you open |
| Cinema, only when you tap a button | YouTube, ticket shops, maps, phone | Opens that page or app |
| Free games | store-site-backend-static.ak.epicgames.com; covers are shown from Epic's image server, such as cdn1.epicgames.com | Language and the store country you choose |
| Free games: Fab assets (can be turned off) | forums.unrealengine.com, Epic's public announcement thread; its images are shown from the address given there (cloudfront.net) | A plain request, only while the screen is open |
| Free games: regular price, only when the store gives none | gamerpower.com | A plain request, only while the screen is open |

The bus (except Izmir's open data), match, dictionary, pharmacy, cinema, prayer time and free game services are unofficial or undocumented and may change without notice. There is no telemetry, no account and no payment.

There are no ads. While you have no albums, the Albums card invites you to install [Album Gallery](https://community.obsidian.md/plugins/album-gallery), a free plugin by the same author.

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

English dictionary entries by [FreeDictionaryAPI.com](https://freedictionaryapi.com), from [Wiktionary](https://en.wiktionary.org), CC BY-SA 4.0. English–Turkish word list: data from [Wiktionary](https://www.wiktionary.org) via [DBnary](http://kaiko.getalp.org/about-dbnary/) / [WikDict](https://www.wikdict.com), CC BY-SA 4.0. Weather data by [Open-Meteo](https://open-meteo.com), CC BY 4.0. Formula 1 results by [Jolpica F1](https://github.com/jolpica/jolpica-f1) and [OpenF1](https://openf1.org), CC BY-NC-SA 4.0. Regular prices of some games by [GamerPower](https://www.gamerpower.com).
