# Life Tracker

[![CI](https://github.com/jbioci00/life-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/jbioci00/life-tracker/actions/workflows/ci.yml)

A daily check-in app for tracking sleep, body, mind and habits, built with **React Native (Expo) and TypeScript**.
Answer a short set of questions each day, see how your days compare, and get insights and tips based on your own data.
All data stays on your device.

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.png" width="23%" alt="Home" />
  <img src="docs/screenshots/history.png" width="23%" alt="History" />
  <img src="docs/screenshots/insights.png" width="23%" alt="Insights" />
  <img src="docs/screenshots/settings.png" width="23%" alt="Settings" />
</p>## Screenshots

<p align="center">
  <img src="docs/screenshots/home.png" width="23%" alt="Home" />
  <img src="docs/screenshots/history.png" width="23%" alt="History" />
  <img src="docs/screenshots/insights.png" width="23%" alt="Insights" />
  <img src="docs/screenshots/settings.png" width="23%" alt="Settings" />
</p>
## Features

- **Check-in, one question at a time** with an interactive 1-10 slider (colour and haptic feedback on every step)
- **One consistent scale:** 10 is always good. Stress and tiredness are asked as *calm* and *energy*; counters such as alcohol and caffeine are converted to a score
- **Dashboard:** day score, scores for sleep, physical, mental and habits, 14-day heatmap, weight trend
- **Insights:** averages per question for 7 or 30 days (weakest first), a "what affects you" analysis, and everyday tips for the weakest areas
- **Weight tracking** shown as a 7-day trend instead of noisy daily values
- **Counters through the day** (coffee, alcoholic drinks) instead of remembering in the evening
- **Personalisation:** starter profiles (Essentials, Student, Fitness, Cut back, Mental wellbeing), per-question switches, work days, weekly weighing
- **Backfill** missed days, **JSON export**, dark mode that follows the system

## How it is built

```
UI (App.tsx, Checkin, Dashboard, Insights, Settings ...)
        │  only calls the repository
        ▼
src/db.ts            repository: save, patch, settings, export
        │
        ▼
src/storage/         Storage interface + AsyncStorage adapter + versioned migrations
```

Business logic is kept as **pure, tested functions** with no React Native imports:

| File | Responsibility |
|---|---|
| `src/score.ts` | Converts answers into 1-10 scores per question, section and day |
| `src/stats.ts` | Period averages, correlations, tips, weight trend, post-save summary |
| `src/plan.ts` | Which questions are asked on a given day, profiles, missed days |
| `src/storage/migrate.ts` | Upgrades stored data from every earlier version (v1 to v6) |

Design decisions:

- **Questions are data** (`src/questions.ts`), so screens never change when a question is added.
- **Soft deletes and timestamps** on every record, so a sync backend can be added without a data migration.
- **Storage behind an interface**, so AsyncStorage can be swapped for SQLite or a remote store without touching the screens.
- **No chart or slider libraries:** the heatmap, bars and slider are built from plain views.
- **Insights are labelled honestly:** they describe patterns in your data, not causes, and need at least 7 entries.

## Getting started

```bash
npm install
npx expo start        # then press a (Android), i (iOS) or w (web)
```

## Scripts

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript in strict mode |
| `npm test` | Unit tests (Vitest) |
| `npm start` | Start the Expo dev server |

Continuous integration runs the type check and the tests on every push and pull request (`.github/workflows/ci.yml`).

## Roadmap

- [ ] Custom questions
- [ ] Daily reminders
- [ ] Import from a JSON backup
- [ ] Optional sync backend (REST API + PostgreSQL)
- [ ] Goals and streak rewards

## License

MIT (see `LICENSE`).
