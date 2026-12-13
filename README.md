# Nihongo Studio

An interactive, zero-dependency Japanese learning web app built with vanilla HTML, CSS, and JavaScript.

## Features

- **Kana Chart (仮名):** Interactive Hiragana and Katakana tables (46 basic characters + 25 dakuten/handakuten), Japanese Web Speech audio pronunciation, visual mnemonics, example words, and learned-progress tracking.
- **Flashcards (単語):** 32 essential vocabulary cards across 5 categories (*Greetings, Numbers & Time, Food & Drink, Travel & Places, Daily Verbs*) with furigana/romaji toggles, example sentences, and spaced-repetition grading.
- **Quiz (クイズ):** 10-question multiple-choice rounds for Hiragana, Katakana, and Vocabulary with instant feedback and scoring.
- **Writing & Grammar (練習):** HTML5 `<canvas>` Kana stroke-tracing pad with toggleable character guide, plus clickable JLPT N5 particle and grammar cards.
- **Light & Dark Mode + Local Progress:** Automatic theme detection with manual toggle, and XP/mastery persisted in `localStorage`.

## Project Structure

```text
nihongo-studio/
├── index.html   # App markup and section layout
├── styles.css   # Responsive light/dark theme and component styles
├── data.js      # Kana, vocabulary, and JLPT N5 grammar datasets
├── app.js       # Interactive UI, quiz engine, speech synthesis, and canvas pad
└── README.md    # Setup and usage instructions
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
