# LA4CS Challenge Quiz — source archive

A three-set practice interface with saved rounds, deterministic answer shuffling, immediate explanations, score summaries and retry-missed rounds. The original subject question banks are preserved privately. Each public set contains one invented parcel/token example so the UI and engine remain runnable.

## Run

Use Node.js 24 or newer and the included pnpm lockfile.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` to build the app. Replace the invented arrays in `app/questions.ts`, `app/hard-questions.ts` and `app/final-questions.ts` with your own permitted content for a new subject. Do not commit private course banks. The original hosting project identity, generated caches, player data and source course materials are excluded.

See [the reusable gamification build guide](docs/building-a-gamified-quiz-site.md), including the proposed compact Double Down and downloadable feedback designs.
