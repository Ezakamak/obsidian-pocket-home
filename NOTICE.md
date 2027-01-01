# Third-party work in Pocket Home

Pocket Home is licensed under the GNU General Public License v3.0 (see `LICENSE`). Versions 0.1.0 and 0.1.1 were released under the MIT License.

| Work | Where | Licence | Source |
| --- | --- | --- | --- |
| Stockfish 19 lite, single-threaded WebAssembly build (npm `stockfish` 19.0.2), unmodified files; the path of the `.wasm` file is filled in when the engine starts | npm dependency, embedded in `main.js` by the build | GPL-3.0 | https://github.com/nmrugg/stockfish.js, https://github.com/official-stockfish/Stockfish |
| Chess pieces by Colin M. L. Burnett (cburnett), from @lichess-org/chessground 10.1.1 | `src/stil.css` | GPL-2.0 or later | https://github.com/lichess-org/chessground |
| chess.js 1.4.0 | dependency | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| three.js 0.170.0 | dependency | MIT | https://github.com/mrdoob/three.js |
| qrcode-generator 2.0.4 | dependency | MIT | https://github.com/kazuhikoarase/qrcode-generator |
| Holiday data generated from date-holidays 3.40.1, some names translated | `src/veri/gunler.json` | CC BY-SA 4.0 | https://github.com/commenthol/date-holidays |
| English–Turkish and Turkish–English word list. Data from Wiktionary via DBnary / WikDict; the two directions merged, re-ranked, shortened and filtered by `betik/ingilizce.py`; about 400 everyday entries were completed by hand (`betik/ingilizce_ek.txt`). The ranking looks at word frequencies from wordfreq (Robyn Speer, CC BY-SA 4.0), the filter checks Turkish spellings against the headwords of the TDK dictionary; neither is included. The list stays under the licence of its source | `src/veri/ingilizce.txt`, embedded in `main.js` by the build | CC BY-SA 4.0 | https://www.wikdict.com, http://kaiko.getalp.org/about-dbnary/, https://www.wiktionary.org |
| English dictionary entries from FreeDictionaryAPI.com (content from Wiktionary), fetched at run time; shortened, labels and order of senses adapted | not included | CC BY-SA 4.0 | https://freedictionaryapi.com, https://en.wiktionary.org |
| Landscape photographs "Champagne Castle 1" and "Stierberg Sunrise", skies and the 3D chess set, cropped and relit | `src/satranc`, `src/resim` | CC0 | https://polyhaven.com |
| Pitch detection from obsidian-chromatic-tuner, Copyright (c) 2026 Damian Evans | `src/veri/pitch.ts`, licence text in the file and in `main.js` | MIT | https://github.com/Damianeire/obsidian-chromatic-tuner |
| Chess sounds: move, capture, wooden thunk, bell and fanfare from ChessX, Copyright (c) the ChessX developers; cut and levelled | `src/satranc/ses_*.mp3` | GPL-2.0-or-later | https://github.com/Isarhamster/chessx/tree/master/data/sounds |
| Dice on a wooden table, dice in hand, coins, coin in a cup and mechanical metronome, by Joseph Sardin (sounds 0581, 0582, 0583, 0194, 0339, 0468), cut into single hits | `src/ses/zar*`, `src/ses/para_dus.mp3`, `src/ses/metro*` | CC0 | https://bigsoundbank.com |
| Coin toss: "coin flip" by Raventhornn (Freesound 181189); coin spinning down on the table: "coin-spin-fall-01" by Vehicle (319631); cut, speed unchanged, by `betik/para_sesi.py` | `src/ses/para_at.mp3`, `src/ses/para_don.mp3` | CC0 | https://huggingface.co/datasets/Fhrozen/FSD50k |
| Bell for the timer, "Bell dings/chimes" by PWL, shortened | `src/ses/zil.mp3` | CC0 | https://opengameart.org/content/bell-dingschimes |
| cannon-es 0.20.0 | dependency | MIT | https://github.com/pmndrs/cannon-es |
| Currency rates outside the Turkish central bank list, fetched at run time | not included | CC0 | https://github.com/fawazahmed0/exchange-api |
| Exchange rate history from Frankfurter, fetched at run time; a daily blend of rates published by central banks, not an official rate | not included | free public API, code under MIT | https://frankfurter.dev |
| Bus stops, lines and arrivals in İzmir: open data of İzmir Metropolitan Municipality (İzmir Büyükşehir Belediyesi açık verisi, ESHOT), fetched at run time; names are shown in title case, arrival times are counted from the last position of each vehicle | not included | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | https://acikveri.bizizmir.com/tr/license |
| Moon map | `src/resim/ay.webp` | public domain | NASA |
| Formula 1 race calendars 2026 and 2027 from sportstimes/f1 (f1calendar.com), Copyright (c) 2021 Andrew Yates, Si Jobling, Andy Higgs; one unused field removed | `src/veri/f1_takvim.json`, licence text in `src/veri/f1.ts` and in `main.js` | MIT | https://github.com/sportstimes/f1 |
| Circuit outlines from bacinger/f1-circuits, Copyright (c) 2019-2025 Tomislav Bacinger; simplified and rescaled, a few names changed | `src/veri/f1_pist.json`, licence text in `src/veri/f1.ts` and in `main.js` | MIT | https://github.com/bacinger/f1-circuits |
| Formula 1 results and standings from Jolpica F1, fetched at run time | not included | CC BY-NC-SA 4.0 (data) | https://github.com/jolpica/jolpica-f1 |
| Formula 1 practice and sprint qualifying results from OpenF1, fetched at run time | not included | CC BY-NC-SA 4.0 (data) | https://openf1.org |
| World Magnetic Model 2025 coefficients (WMM2025), produced by NOAA/NCEI and the British Geological Survey. This file contains U.S. Government material that is not subject to copyright protection | `src/veri/namaz_sapma.ts` | US public domain | https://www.ncei.noaa.gov/products/world-magnetic-model |
| Game covers, names and descriptions from the Epic Games Store and images from Epic's Fab announcements, fetched at run time | not included | belong to their owners; shown under Epic's Fan Content Policy. Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic. | https://legal.epicgames.com/epicgames/fan-art-policy |
| Regular prices of games for which the store gives none, fetched at run time | not included | free to use with a visible link | https://www.gamerpower.com/api-read |

## Formula 1 team logos

Team logos in `src/resim/l_*.webp`, turned white. Mercedes, McLaren, Audi, Alpine, Haas, Cadillac, Ferrari, Red Bull and Aston Martin (historic emblem) are cut from files that Wikimedia Commons lists as public domain, mostly as simple text logos. The Williams emblem is by DJClements, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [Williams Racing Monogram.png](https://commons.wikimedia.org/wiki/File:Williams_Racing_Monogram.png). All of them are trademarks of their owners and only name the team. Pocket Home is not connected with Formula 1 or any team.
