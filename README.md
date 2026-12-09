# SahiNahi

**Live site: https://georgeonweb3.github.io/sahinahi/**

SahiNahi is an Indian version of Rotten Tomatoes. *Sahi* means fresh (positive), *Nahi* means rotten (negative). It aggregates reviews of Indian movies — Bollywood plus Tamil, Telugu, Malayalam, Kannada, Bengali and Marathi cinema — and OTT shows. Every review is marked Sahi or Nahi, and a title's score is the percentage of Sahi reviews.

## What it does

- **Homepage** with Trending Now, New Releases and Certified Sahi shelves, plus a full catalog.
- **24 seeded real Indian titles** (movies + OTT shows) across 7 languages, each with original poster art, cast, language, release date, runtime, synopsis and critic/audience summaries.
- **Title pages** showing critic Sahi% and audience Sahi% with the review counts behind them.
- **Search and filters** by title/cast text, language, genre and type (Movie / OTT Show), with sorting by trending, newest, critic score, audience score or A–Z.
- **User accounts** (stored locally in the browser for this demo) to rate a title Sahi or Nahi with a short review. The audience score updates instantly and persists across reloads; changing your rating never double-counts.
- **Certified Sahi badge** — awarded only when the critic score is ≥ 75% **and** the audience score is ≥ 75%, backed by at least 10 critic and 50 audience reviews. Title pages that don't qualify say exactly which threshold they miss.
- **Responsive** mobile and desktop design with keyboard-accessible controls.

## Try it in 30 seconds

1. Open the live site and click any title.
2. Click **Sign in to rate → Use demo account** (or create your own account).
3. Pick **Sahi** or **Nahi**, write a short review, submit — watch the audience percentage and review count change. Reload the page: your rating is still there.

Demo account (if you prefer typing): username `demo`, password `sahi123`.

## How scores work

Scores are computed from review counts, never hard-coded percentages: `Sahi% = round(Sahi reviews / total reviews × 100)`. Seed counts live in `data.js`; your ratings add to the audience counts in `localStorage`. The badge rule and all score math live in `logic.js` and are covered by `test.mjs`.

## Run locally

No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Run the data/logic checks:

```bash
node test.mjs
```

## Files

- `index.html` — page shell, header, auth modal
- `styles.css` — responsive design system
- `data.js` — seeded catalog (24 titles with review counts)
- `logic.js` — score percentages, Certified Sahi rule, trending score
- `app.js` — routing, rendering, search/filters, accounts, rating flow
- `test.mjs` — automated checks for catalog integrity and score mechanics

## Notes

Accounts and ratings are stored in the browser's `localStorage` for this demo build, so each visitor's ratings persist on their own device. Poster art is original generated SVG, not copyrighted poster imagery.
