# Internship Copilot

Finds internships for students, works out how well each one fits, and shows them on a radar.

**Status:** stage 2 of 6. The scout collects real internships and AI reads the required skills. There is no interface yet.

## How the scout works

```mermaid
flowchart LR
  A[Greenhouse, Lever, Ashby, Arbeitnow] --> B[Adapters: one job format]
  B --> C[Keep likely internships]
  C --> D[Remove duplicates]
  D --> E[(PostgreSQL)]
  E --> F[Groq reads new ads]
  F --> G[Our code checks each fact]
  G --> E
```

- **Sources** are fetched in parallel. If one fails, the error is logged and the others continue.
- **Internships** are found by keywords in the title and job type. This is a rough filter.
- **Duplicates** are stopped by a unique source and job ID. An Arbeitnow ad that matches a company's own ad (same company, title and city) is skipped.

## How the AI is used

- Groq only extracts facts from an ad: required skills, location, deadline, and whether it is an internship. It never decides the match score.
- **Checked by our code:** a skill, location or deadline is kept only if the ad's own text contains it. A deadline without a year is left empty.
- **One skill list:** `server/src/config/skills.ts` maps "JS" and "JavaScript" to one skill. Required skills outside the list are saved in `otherSkills`.
- **Read once:** results are cached by a hash of the title and description. An invalid answer gets one retry, then the ad is marked as failed.
- **Limits:** if the Groq limit is reached, reading stops and the remaining ads wait for the next run.
- **Match score:** `round(100 * required skills the user has / all required skills)`, or null if the ad lists no skills.

## Run it

You need Node.js 24 and PostgreSQL.

1. `npm install`
2. Copy `server/.env.example` to `server/.env` and fill in the values. Special characters in the password in `DATABASE_URL` must be URL-encoded, for example `@` becomes `%40`.
3. `npm run db:generate` creates the database client. `npm run db:migrate` creates the database and its tables.
4. `npm run scout`

| Command | What it does |
|---|---|
| `npm run scout` | Fetch and save internships, then print a summary per source |
| `npm run extract` | Continue reading ads that are still waiting. Add `-- --retry-failed` to try failed ads again |
| `npm run eval` | Measure the AI against the 15 ads in `server/eval/labels.json` |
| `npm test` | Run the unit tests. No internet or database needed |
| `npm run typecheck` | Check the TypeScript types |

## Where things are

| Path | Contents |
|---|---|
| `server/src/sources/` | One adapter per job source |
| `server/src/config/companies.ts` | Companies whose job boards we read |
| `server/src/internship.ts` | The keyword filter |
| `server/src/dedupe.ts`, `server/src/save.ts` | Duplicate rules and saving |
| `server/prisma/schema.prisma` | Database tables |
| `server/src/ai/` | Groq client, extraction and caching |
| `server/src/score.ts` | Match score |
| `server/eval/` | Correct answers and results of the AI evaluation |
| `client/` | Placeholder until stage 3 |

To add a source, write an adapter, list it in `server/src/sources/index.ts`, and add its name to `SourceId` and the `Source` enum.

## Evaluation

`server/eval/labels.json` holds the correct skills for 15 real ads in English, German, French and Dutch. The ad texts belong to the companies, so they are not in this repository and `npm run eval` needs a local copy in `server/eval/ads/`.

| Prompt | Precision | Recall |
|---|---|---|
| First version | 68% (38 of 56) | 100% (38 of 38) |
| Clearer rules for optional skills | 100% (38 of 38) | 100% (38 of 38) |

Model: `openai/gpt-oss-120b`, 22 December 2026. The correct answers were drafted by an AI assistant and then checked by hand. The prompt was improved using these same 15 ads, so expect lower numbers on new ads.

## Data sources

Every job links to its original ad. The terms for commercial use are not checked yet, so every source is marked `unknown`.
