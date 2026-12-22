# Internship Copilot

Finds internships for students, works out how well each one fits, and shows them on a radar.

**Status:** stage 4 of 6. You can create an account, pick skills, see internships on the radar and track applications. A daily scout looks for new ones and can email you. The app runs only on your own computer until stage 5.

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

## How the interface works

```mermaid
flowchart LR
  A[React in client/] -->|/api| B[Express in server/]
  B --> C[Scores and places, worked out per request]
  C --> D[(PostgreSQL)]
  B -->|Check now| E[Scout runs in the background]
  E --> D
  A -->|asks for progress every 1.5 s| B
```

- **Scores are not stored.** The server works them out from the user's skills and each ad's skills on every request, so they are never out of date.
- **Radar positions** come from a pure function in `client/src/radar.ts`. Distance shows the score. The angle comes from the job's ID, and only the angle changes to avoid overlaps.
- **Your search:** you pick kinds of internship, working hours and places (Riga, remote, all of Europe or single countries). `server/src/search.ts` compares them with each job. The kind comes from the ad's title and the hours from its text, by simple rules in our code. Ads that do not state their hours or place stay visible with a label.
- **Old ads:** a job that no scout has seen for 14 days leaves the radar, but stays in the tracker.
- **Local only:** the server listens only on this computer and refuses unknown host names.

## Accounts and the daily scout

```mermaid
flowchart LR
  A[Every minute: past 7:00 in Riga and not done today?] --> B[One scout for everyone]
  B --> C[AI reads new ads]
  C --> D{New strong matches for this user?}
  D -->|yes| E[One email]
  D -->|no| F[No email]
```

- **Sign-in** uses [Better Auth](https://better-auth.com): confirmed email addresses, hashed passwords, session cookies and limits on repeated tries. We wrote no password code ourselves.
- **Private data:** one check in `server/src/api/app.ts` finds the signed-in user, and every query uses that user's ID. A user ID in a request is refused. `server/test/api/accounts.test.ts` proves this with two users.
- **Daily run:** the server asks every minute if today's run is due, so it also works if the computer was off at 7:00. A run that fails is tried again after an hour.
- **Alerts** are off until the user switches them on. Each match is emailed once, at most one email a day. The unsubscribe link works without signing in.
- **Paused:** no emails, and no internships found after that moment.
- **Plans:** everyone is on `free`. Every check goes through `canUse` in `server/src/plan.ts`.
- **Emails** go through Resend. Without a key they are printed in the terminal. Resend's test sender only writes to your own address, so other users need your own domain.

## How the AI is used

- Groq only extracts facts from an ad: required skills, location, deadline, and whether it is an internship. It never decides the match score.
- **Checked by our code:** a skill, location or deadline is kept only if the ad's own text contains it. A deadline without a year is left empty.
- **One skill list:** `server/src/config/skills.ts` maps "JS" and "JavaScript" to one skill, for tech, business, design and languages. Required skills outside the list are saved in `otherSkills` as the ad writes them. They count for the score too, and users can add their own skills.
- **Reading order:** the daily AI limit goes first to ads that fit a user's search. Raising `EXTRACTION_VERSION` makes the AI read older ads again.
- **Read once:** results are cached by a hash of the title and description. An invalid answer gets one retry, then the ad is marked as failed.
- **Limits:** if the Groq limit is reached, reading stops and the remaining ads wait for the next run.
- **Match score:** `round(100 * required skills the user has / all required skills)`, or null if the ad lists no skills.

## Run it

You need Node.js 24 and PostgreSQL.

1. `npm install`
2. Copy `server/.env.example` to `server/.env` and fill in the values. Special characters in the password in `DATABASE_URL` must be URL-encoded, for example `@` becomes `%40`.
3. `npm run db:generate` creates the database client. `npm run db:migrate` creates the database and its tables.
4. `npm run dev`, then open http://localhost:5173. The link to confirm your email is printed in the terminal, unless you set up Resend.

| Command | What it does |
|---|---|
| `npm run dev` | Start the server and the interface |
| `npm run scout` | Fetch and save internships, then print a summary per source |
| `npm run extract` | Continue reading ads that are still waiting. Add `-- --retry-failed` to try failed ads again |
| `npm run eval` | Measure the AI against the 15 ads in `server/eval/labels.json` |
| `npm test` | Run the unit tests. No internet or database needed |
| `npm run test:api` | Test the API. Creates a separate database whose name ends in `_api_test` |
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
| `server/src/api/` | API endpoints and live scout progress |
| `server/src/auth.ts` | Sign-in rules |
| `server/src/daily.ts`, `server/src/alerts.ts` | The daily run and its emails |
| `server/src/search.ts` | Decides which jobs fit a user's search |
| `server/src/config/roles.ts`, `countries.ts` | Words that mark a role or a country |
| `server/src/places.ts` | Sorts jobs by place |
| `server/src/config/tips.ts` | One "Close the gap" tip per skill |
| `client/src/components/` | The screens |
| `client/src/radar.ts` | Radar positions |

To add a source, write an adapter, list it in `server/src/sources/index.ts`, and add its name to `SourceId`, the `Source` enum and the source names in `client/src/text.ts`.

## Evaluation

`server/eval/labels.json` holds the correct skills for 15 real ads in English, German, French and Dutch. The ad texts belong to the companies, so they are not in this repository and `npm run eval` needs a local copy in `server/eval/ads/`.

| Prompt | Precision | Recall |
|---|---|---|
| First version | 68% (38 of 56) | 100% (38 of 38) |
| Clearer rules for optional skills | 100% (38 of 38) | 100% (38 of 38) |

These results are for the first, mostly technical skill list. The prompt now also finds languages and non-technical skills. The correct answers were updated for that, but they still need a check by hand and a new measurement.

Model: `openai/gpt-oss-120b`, 22 December 2026. The correct answers were drafted by an AI assistant and then checked by hand. The prompt was improved using these same 15 ads, so expect lower numbers on new ads.

## Data sources

Every job links to its original ad. The terms for commercial use are not checked yet, so every source is marked `unknown`.
