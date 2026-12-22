# Internship Copilot

Finds internships for students, works out how well each one fits, and shows them on a radar.

**Status:** stage 1 of 6. The scout collects real internships. There is no AI and no interface yet.

## How the scout works

```mermaid
flowchart LR
  A[Greenhouse, Lever, Ashby, Arbeitnow] --> B[Adapters: one job format]
  B --> C[Keep likely internships]
  C --> D[Remove duplicates]
  D --> E[(PostgreSQL)]
```

- **Sources** are fetched in parallel. If one fails, the error is logged and the others continue.
- **Internships** are found by keywords in the title and job type. This is a rough filter.
- **Duplicates** are stopped by a unique source and job ID. An Arbeitnow ad that matches a company's own ad (same company, title and city) is skipped.

## Run it

You need Node.js 24 and PostgreSQL.

1. `npm install`
2. Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL`. Special characters in the password must be URL-encoded, for example `@` becomes `%40`.
3. `npm run db:generate` creates the database client. `npm run db:migrate` creates the database and its tables.
4. `npm run scout`

| Command | What it does |
|---|---|
| `npm run scout` | Fetch and save internships, then print a summary per source |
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
| `client/` | Placeholder until stage 3 |

To add a source, write an adapter, list it in `server/src/sources/index.ts`, and add its name to `SourceId` and the `Source` enum.

## Data sources

Every job links to its original ad. The terms for commercial use are not checked yet, so every source is marked `unknown`.
