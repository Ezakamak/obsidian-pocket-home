# Third-party work in Pocket Home

Pocket Home is licensed under the GNU General Public License v3.0 (see `LICENSE`). Versions 0.1.0 and 0.1.1 were released under the MIT License.

| Work | Where | Licence | Source |
| --- | --- | --- | --- |
| Stockfish 19 lite, single-threaded WebAssembly build (npm `stockfish` 19.0.2), unmodified files; the path of the `.wasm` file is filled in when the engine starts | `src/satranc/stockfish-19-lite-single.*` | GPL-3.0 | https://github.com/nmrugg/stockfish.js, https://github.com/official-stockfish/Stockfish |
| Chess pieces by Colin M. L. Burnett (cburnett), from @lichess-org/chessground 10.1.1 | `src/stil.css` | GPL-2.0 or later | https://github.com/lichess-org/chessground |
| chess.js 1.4.0 | dependency | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| three.js 0.170.0 | dependency | MIT | https://github.com/mrdoob/three.js |
| qrcode-generator 2.0.4 | dependency | MIT | https://github.com/kazuhikoarase/qrcode-generator |
| Holiday data generated from date-holidays 3.40.1, some names translated | `src/veri/gunler.json` | CC BY-SA 4.0 | https://github.com/commenthol/date-holidays |
| Landscape photographs "Champagne Castle 1" and "Stierberg Sunrise", skies and the 3D chess set, cropped and relit | `src/satranc`, `src/resim` | CC0 | https://polyhaven.com |
| Pitch detection from obsidian-chromatic-tuner, Copyright (c) 2026 Damian Evans | `src/veri/pitch.ts`, licence text in the file and in `main.js` | MIT | https://github.com/Damianeire/obsidian-chromatic-tuner |
| Chess sounds: the "SFX" set from Lichess, by Enigmahack; tags removed | `src/satranc/ses_*.mp3` | AGPL-3.0-or-later | https://github.com/lichess-org/lila/tree/master/public/sound/sfx |
| Dice on a wooden table, dice in hand, coins, coin in a cup and mechanical metronome, by Joseph Sardin (sounds 0581, 0582, 0583, 0194, 0339, 0468), cut into single hits | `src/ses/zar*`, `src/ses/para_dus_*`, `src/ses/para_sek.mp3`, `src/ses/metro*` | CC0 | https://bigsoundbank.com |
| Coin toss: "coin flip" by Raventhornn (Freesound 181189); air while it spins: "swish twig" by blukotek (254866) and "Short Swooshes" by CapsLok (181263), cut, sped up and lined up with the spin by `betik/para_sesi.py` | `src/ses/para_at.mp3`, `src/ses/para_hava.mp3` | CC0 | https://huggingface.co/datasets/Fhrozen/FSD50k |
| Bell for the timer, "Bell dings/chimes" by PWL, shortened | `src/ses/zil.mp3` | CC0 | https://opengameart.org/content/bell-dingschimes |
| cannon-es 0.20.0 | dependency | MIT | https://github.com/pmndrs/cannon-es |
| Currency rates outside the Turkish central bank list, fetched at run time | not included | CC0 | https://github.com/fawazahmed0/exchange-api |
| Moon map | `src/resim/ay.webp` | public domain | NASA |
