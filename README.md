# Nihongo Studio

An interactive, zero-dependency Japanese learning web app built with vanilla HTML, CSS, and JavaScript.

## Features

- **Kana Chart (仮名):** Interactive Hiragana and Katakana tables (46 basic characters + 25 dakuten/handakuten) with 2-way script toggles, row filters, Standard Tokyo (`ja-JP`) voice selection & speed control (`0.5x`–`1.15x`), visual mnemonics, look-alike confusable groups, dynamic example words drawn from active vocabulary packs, and learned-progress tracking.
- **Flashcards & Modular JSON Packs (単語):** Lazy-loaded modular JSON vocabulary packs in `data/` (`manifest.json` + 5 built-in packs totaling 188 words with Standard Tokyo pitch-accent patterns and 376 example sentences across JLPT N5, Katakana loanwords, and JLPT N4), toggleable pack chips, custom JSON pack import (`Import JSON`), Prev/Flip/Next navigation + swipe/keyboard shortcuts, multi-sentence rotation (`Another`), furigana/romaji/pitch-accent toggles, and spaced-repetition grading.
- **Quiz (クイズ):** 10-question multiple-choice rounds for Kana (Hiragana, Katakana, Listening, Look-Alikes with row/weak-spot scopes) and Vocabulary (Japanese ↔ English scoped by active pack, category, or unmastered words).
- **Writing & Grammar (練習):** HTML5 `<canvas>` Kana stroke-tracing pad with row filter, stroke-order hints, and 1-second memory mode, plus clickable JLPT N5 particle and grammar cards.
- **Light & Dark Mode + Local Progress:** Automatic theme detection with manual toggle, and XP/mastery/pack settings persisted in `localStorage`.

## Project Structure

```text
nihongo-studio/
├── index.html                  # App markup and section layout
├── styles.css                  # Responsive light/dark theme and component styles
├── data.js                     # Kana, stroke hints, grammar, and core fallback dataset
├── app.js                      # VocabStore, interactive UI, quiz engine, speech, and canvas pad
├── data/
│   ├── manifest.json           # Registry of modular vocabulary & sentence JSON packs
│   └── packs/
│       ├── n5-core.json
│       ├── n5-daily.json
│       ├── n5-nature-city.json
│       ├── katakana-loanwords.json
│       └── n4-essential.json
├── scripts/
│   ├── enrich-pitch.js         # Auto-fills "pitch" from Kanjium (`node scripts/enrich-pitch.js`)
│   └── validate-packs.js       # Zero-dependency pack validator (`node scripts/validate-packs.js`)
└── README.md                   # Setup and usage instructions
```

## How to Install & Run

Because **Nihongo Studio** uses plain HTML, CSS, and JavaScript with no build step or external dependencies, you can run it in seconds:

### Option 1: Open directly in your browser
1. Clone the repository:
   ```bash
   git clone https://github.com/lleehk74/nihongo-studio.git
   cd nihongo-studio
   ```
2. Double-click `index.html` (or open it in Chrome, Firefox, Safari, or Edge).

### Option 2: Run with a local static server (recommended)
Serving over HTTP ensures consistent behavior across all browsers:

**Using Python 3:**
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

**Using Node.js:**
```bash
npx serve .
```

### Option 3: Deploy to GitHub Pages
1. Go to **Settings → Pages** in your GitHub repository.
2. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
3. Your app will be live at `https://lleehk74.github.io/nihongo-studio/`.

## Adding New Vocabulary & Auto-Filling Pitch Accents

When you add new words to `data/packs/*.json` or prepare a custom JSON pack to load with **Import JSON**, you can automatically attach Standard Tokyo pitch-accent values (`pitch`) from Kanjium:

- **Fill missing `pitch` across all built-in packs** (reads `data/manifest.json`):
  ```bash
  node scripts/enrich-pitch.js
  ```
- **Enrich a custom pack JSON file** before importing it into Flashcards:
  ```bash
  node scripts/enrich-pitch.js path/to/my-pack.json
  ```
- **Useful options:**
  - `--dry-run` — preview changes without modifying files
  - `--force` — re-lookup and overwrite existing `pitch` values too
  - `--strict` — exit non-zero if any word cannot be matched
  - `--accents <file>` — read a local copy of Kanjium `accents.txt` instead of downloading/caching
- **Validate all packs afterward:**
  ```bash
  node scripts/validate-packs.js
  ```

## Attribution

- Standard Tokyo pitch-accent numbers are derived in part from [Kanjium](https://github.com/mifunetoshiro/kanjium) (CC BY-SA 4.0): *"The pitch accent notation, verb particle data, phonetics, homonyms and other additions or modifications to EDICT, KANJIDIC or KRADFILE were provided by Uros O. through his free database."*
