# Stage prompts for Claude Code

Paste one prompt at a time. Try the result yourself before moving to the next stage.

## Before you start

1. Create an empty folder called `internship-copilot`.
2. Put `CLAUDE.md`, `PROMPTS.md` and `design-reference.html` in it.
3. Install Node.js, Git and PostgreSQL (or Docker, to run PostgreSQL in a container).
4. Create a Groq API key. Put it only in the `.env` file, never in the chat.
5. Open the folder in Claude Code and paste the first prompt.

---

## Stage 1: Real data

```
Read CLAUDE.md and design-reference.html. We are doing stage 1 only: real internship data.

Build:
- the project structure, with client and server folders and a README
- the database schema for companies, jobs and scout runs
- source adapters for Arbeitnow, Greenhouse, Lever and Ashby
- a companies config file. Suggest about 20 tech companies relevant to Riga, remote or Europe. Verify that each board really responds, and leave out the ones that don't
- a command, npm run scout, that fetches jobs, keeps likely internships, removes duplicates and saves them
- unit tests for the adapters, using saved sample responses

No AI and no interface yet.

It is done when npm run scout saves real internships, running it twice creates no duplicates, and it prints a summary per source.

Show me your plan first and wait for my OK.
```

## Stage 2: AI reads the ads

```
Stage 2 only: extract skills with Groq and calculate the match score.

Build:
- the fixed skill list, with aliases such as JS for JavaScript
- the Groq extraction with schema validation, one retry and caching
- the match score as a pure function
- a small evaluation: 15 real ads with the correct skills in a file, and a command that reports precision and recall. Draft the correct answers, then let me check them by hand

Cover these cases with tests: an ad in Latvian, an ad with no skills listed, invalid JSON from the model, and an ad containing instructions aimed at the AI.

It is done when new jobs get skills automatically and I can see the evaluation results.

Show me your plan first and wait for my OK.
```

## Stage 3: The interface

```
Stage 3 only: build the radar and tracker in React from design-reference.html.

Build:
- the API endpoints the interface needs
- the setup screen, scouting screen, radar with detail panel, and tracker
- real loading, empty and error states
- a link to the original ad in the detail panel

There are no accounts yet, so use one local demo user. The scouting screen must show real progress, not a fake timer.

Compare your result with the design using screenshots at 1440 px and 390 px wide, and fix the differences.

It is done when I can pick skills, see real internships on the radar, mark a skill as learned and watch dots move, and track an application.

Show me your plan first and wait for my OK.
```

## Stage 4: Accounts and the daily scout

```
Stage 4 only: accounts, the daily scout and email alerts.

Build:
- sign-up and sign-in with an established auth library. Compare two options for me first
- each user's own skills, locations, hidden jobs and tracker
- the scout as a daily scheduled job at 7:00 Europe/Riga
- one daily email with new strong matches, only if there are any, with an unsubscribe link
- pause scout, export my data, and delete my account
- the plan field and the canUse function from CLAUDE.md. Everyone is on free for now

Add tests proving that one user cannot read or change another user's data.

Show me your plan first and wait for my OK.
```

## Stage 5: Polish and launch

```
Stage 5 only: get this ready for the public and for my portfolio.

Build:
- Playwright tests for the main journey: sign up, see matches, save one, move it to Applied
- GitHub Actions that run all tests on every push
- a security review of the whole project, with fixes for what you find
- deployment. Compare two hosting options with their current prices, and let me choose
- a README with a screenshot, an architecture diagram, how to run it, the evaluation results, and what I would improve next

Do not deploy or create any paid service without asking me.

Show me your plan first and wait for my OK.
```

## Stage 6 (later): 5 euros per month

Do this only when people already use the free version, and after checking the business and tax rules.

```
Stage 6 only: add a Pro plan for 5 euros per month with Stripe, in test mode.

Build:
- Stripe Checkout for subscribing and the Stripe customer portal for cancelling and changing cards. Card details must never touch our server
- a webhook that verifies Stripe's signature, handles repeated events safely, and is the only thing that changes a user's plan
- Pro features controlled through canUse
- correct behaviour for a failed payment, a cancellation, and a refund
- a filter so paid features only use sources whose commercialUse is allowed

Read the current Stripe docs first. Test every case with Stripe's test cards. List what I must do myself before going live, including anything legal or tax-related that I should ask a professional about.

Show me your plan first and wait for my OK.
```
