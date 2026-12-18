# VulnTrack Lite

A small full-stack app for tracking security vulnerabilities ("findings") from the moment they are reported until they are fixed. Built with the MERN stack (MongoDB, Express, React, Node.js).

![Dashboard](docs/screenshots/01-dashboard.png)

## The problem

Small teams often track security issues from scans, pentests or bug reports in spreadsheets or chat threads. Findings get lost, nobody knows how many critical issues are still open, and "is this fixed?" means scrolling back through messages.

VulnTrack Lite gives a team one place to:

- record each finding with a severity and the affected system,
- see at a glance how many are still open, and how severe they are,
- find a finding quickly, and mark it fixed when it is resolved.

## Features

| Feature | Details |
|---|---|
| Report a finding | Title, affected asset, severity (Low / Medium / High / Critical), optional description |
| Dashboard summary | Open vs fixed counts, % resolved, open findings by severity (counted by MongoDB, not the browser) |
| List | Newest first, colour-coded severity badges, fixed findings are struck through |
| Search & filter | Search title or asset (case-insensitive), filter by severity and status, combine them |
| Update | Mark fixed / reopen in one click, or edit every field |
| Delete | Asks for confirmation first |
| Validation | Checked in the browser for instant feedback **and** on the server (express-validator + Mongoose schema); server errors are shown next to the right field |
| Error handling | Clear messages for "server down", invalid input, bad ids, unknown routes and malformed JSON; a retry button when loading fails |
| Responsive | Works on phone-sized screens |

### User workflows

1. **Report**: fill in the form, then click **Add finding**. It appears at the top of the list and the counts update.
2. **Triage**: use the severity filter (e.g. *Critical*) and the status filter *Open* to see what needs attention first.
3. **Resolve**: click **Mark fixed**. The open count drops and the finding is struck through. Use **Reopen** if it comes back.
4. **Correct**: click **Edit**, change the fields in the form, then **Save changes** (or **Cancel**).
5. **Clean up**: click **Delete** and confirm.

## Technologies

| Layer | Tech | Why |
|---|---|---|
| Database | MongoDB + Mongoose 9 | Flexible documents; the schema adds types, limits and allowed values |
| Backend | Node.js, Express 5 | Express 5 sends errors from async handlers to the error handler automatically, so no try/catch boilerplate |
| Validation | express-validator 7 | Declarative rules per route; `matchedData()` keeps only validated fields (blocks mass-assignment) |
| Frontend | React 19, Vite 8 | Function components + hooks; Vite for fast dev server and proxy |
| Backend tests | Node's built-in test runner, Supertest, mongodb-memory-server | Real HTTP requests against a real (in-memory) MongoDB |
| Frontend tests | Vitest, React Testing Library, jsdom | Tests behaviour the way a user sees it (labels, buttons, text) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React components] --> Hook[useFindings hook] --> Client[api/findings.js]
  end
  Client -- "/api/* (Vite proxy in dev)" --> Routes
  subgraph "Express API (Node.js)"
    Routes[routes/findings.js] --> Validate[middleware/validateFinding.js] --> Ctrl[controllers/findingController.js]
    Ctrl --> Model[models/Finding.js]
    Ctrl -. errors .-> Err[middleware/errorHandler.js]
  end
  Model --> DB[(MongoDB)]
```

Each request flows **route → validation → controller → model → database**. Any thrown error ends up in one central error handler that turns it into a JSON response with the right status code.

```
vulntrack-lite/
├── backend/
│   ├── src/
│   │   ├── app.js                 Express app (routes + error handlers), no listen(): used by tests
│   │   ├── server.js              Connects to MongoDB, then starts listening
│   │   ├── seed.js                Loads example data (npm run seed)
│   │   ├── config/db.js           Database connection
│   │   ├── models/Finding.js      Schema + allowed severities/statuses
│   │   ├── middleware/            Validation rules, 404 + central error handler
│   │   ├── controllers/           What each endpoint does
│   │   └── routes/findings.js     URL → validation → controller
│   └── tests/findings.test.js     23 API tests
├── frontend/
│   └── src/
│       ├── api/findings.js        Every backend call; turns failures into ApiError
│       ├── hooks/useFindings.js   Loads list + summary, add/update/remove, ignores stale replies
│       ├── components/            SummaryCards, FindingForm, FilterBar, FindingList
│       ├── App.jsx                Page layout and UI state (filters, editing)
│       └── *.test.js(x)           20 UI and API-client tests
├── docs/screenshots/
└── SETUP_WINDOWS.md               Step-by-step setup for beginners
```

### REST API

Base URL: `http://localhost:5000/api`

| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | | `200 {status:"ok"}` | |
| GET | `/findings` | `?severity=High&status=Open&search=sql` (all optional) | `200 [findings]` newest first | `400` bad filter value |
| GET | `/findings/summary` | | `200 {total, open, fixed, openBySeverity}` | |
| GET | `/findings/:id` | | `200 finding` | `400` bad id, `404` |
| POST | `/findings` | `{title, affectedAsset, severity, description?, status?}` | `201 finding` | `400` with `errors: [{field, message}]` |
| PUT | `/findings/:id` | any subset of the fields above | `200 finding` | `400`, `404` |
| DELETE | `/findings/:id` | | `200 {message}` | `400`, `404` |

A finding looks like:

```json
{
  "_id": "6763c1f0a2b4c5d6e7f80911",
  "title": "SQL injection in login form",
  "affectedAsset": "auth-service",
  "severity": "Critical",
  "status": "Open",
  "description": "…",
  "createdAt": "2026-12-18T09:30:00.000Z",
  "updatedAt": "2026-12-18T09:30:00.000Z"
}
```

## Setup and installation

**Requirements**

- **Node.js 22.22+ or 24 LTS** (download "LTS" from https://nodejs.org). The backend alone works on Node 20.19+, but the frontend tools (Vite 8, Vitest 5) need Node 22+.
- **MongoDB**: either installed locally (Community Server, runs on port 27017) or a free MongoDB Atlas cluster.

Beginner-friendly Windows steps, including Atlas, are in [SETUP_WINDOWS.md](SETUP_WINDOWS.md).

```bash
git clone https://github.com/Nicode32/vulntrack-lite.git
cd vulntrack-lite

# Backend
cd backend
npm install
cp .env.example .env       # Windows PowerShell: copy .env.example .env
# edit .env if you use Atlas instead of local MongoDB
npm run seed               # optional: adds 6 example findings

# Frontend (new terminal)
cd frontend
npm install
```

`backend/.env`:

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/vulntrack
```

## Running the application

Use two terminals:

```bash
# Terminal 1
cd backend
npm run dev        # http://localhost:5000  (restarts on file changes)

# Terminal 2
cd frontend
npm run dev        # http://localhost:5173  ← open this in the browser
```

In development, Vite forwards every `/api/...` request to the backend, so the browser only ever talks to one address and no CORS setup is needed.

Production build of the frontend: `cd frontend && npm run build` (output in `frontend/dist`).

## Testing

```bash
cd backend  && npm test    # 23 tests: every endpoint, validation, filters, summary, error cases
cd frontend && npm test    # 20 tests: form validation, API client errors, main user flows
```

The backend tests start a temporary in-memory MongoDB, so they never touch your real data (the first run downloads a MongoDB binary, about 1 to 2 minutes).

What is covered:

- **API responses**: status codes and body shape for every endpoint, including 400/404 paths.
- **Database operations**: after create/update/delete, the tests read MongoDB directly to confirm the change really happened (or, for invalid updates, did *not* happen).
- **Security-relevant cases**: clients cannot set `_id`/`createdAt` or unknown fields; regex characters in search are treated as text; malformed JSON returns 400 and oversized bodies return 413 instead of 500.
- **UI flows**: create, mark fixed, edit, delete with confirmation (and cancelling it), filtering, empty state, server-down banner with retry, server validation errors shown on the right field.

Manual end-to-end check (done in a real browser against local MongoDB): create → counts go up and form clears → mark fixed → open count goes down → delete with confirm → finding is gone. No console errors or failed requests.

### Bugs found and fixed during testing

| Bug | How it was found | Fix |
|---|---|---|
| "Newest first" order was sometimes wrong | API test created 3 findings quickly; two had the same `createdAt` millisecond and came back in random order | Sort by `{ createdAt: -1, _id: -1 }`: MongoDB ids increase over time, so they break ties |
| A search like `a(b` would crash the query, and `.*` would match everything | Writing the search endpoint test for special characters | User text is escaped before being turned into a regular expression |
| Fast typing in search could show results for an *old* search term | Reasoning about out-of-order responses | Debounced search (300 ms) + the hook ignores any reply that isn't from the latest request |
| A request body over 100 KB returned **500** instead of **413 Payload Too Large** | Checking a Code0 review suggestion about body size (see below) | The error handler now keeps any 4xx status an error already carries; specific handlers run first so their messages are kept |
| Jest tests could not connect to MongoDB (`Missing required sub-document 'driver'`) | First backend test run | The same code worked outside Jest, so the problem was Jest's sandbox. Switched to Node's built-in test runner (no sandbox, one dependency fewer) |

## Screenshots

| | |
|---|---|
| Dashboard with summary and list<br>![](docs/screenshots/01-dashboard.png) | Validation errors<br>![](docs/screenshots/02-validation.png) |
| Search + severity filter combined<br>![](docs/screenshots/03-filters.png) | Editing a finding<br>![](docs/screenshots/04-edit.png) |
| Mobile layout<br>![](docs/screenshots/05-mobile.png) | |

## Known limitations

- **No login or user accounts**: anyone who can reach the app can change data. A real deployment would need authentication and roles (e.g. only security leads can delete).
- **No pagination**: the list loads every matching finding. Fine for hundreds, not for tens of thousands.
- **Last write wins**: if two people edit the same finding at once, the later save overwrites the earlier one silently.
- **Allowed values are defined twice**: severities and statuses live in `backend/src/models/Finding.js` and `frontend/src/constants.js` and must be kept in sync by hand.
- **Search is a simple case-insensitive "contains"** on title and asset (no description search, no fuzzy matching, and it can't use an index on very large collections).
- **No rate limiting**: a client can send unlimited requests (e.g. create thousands of findings). A real deployment would add something like `express-rate-limit`. Request bodies are capped at 100 KB.
- **Delete is permanent**: there is no undo or audit history of who changed what.
- The frontend is only served by the Vite dev server or as static files from `npm run build`; there is no production deployment config.

## AI development experience (Code0)

I used the **Code0** VS Code extension (via OpenRouter) as an assistant for understanding, testing and reviewing the code. My rule was: **never accept an answer without checking it** against the code, the tests or the running app. Several Code0 answers turned out to be partly wrong, and checking them led to a real bug fix. I also used Claude Code during development (project setup, the initial implementation and cross-checking suggestions), and I reviewed and tested that code in the same way.

### 1. Understanding the request flow
- **Asked Code0:** how a `POST /api/findings` request travels from the route to the database, and what happens when validation fails or the database throws.
- **How it helped:** it read the route, validation, controller, model and error-handler files and explained the chain `express.json()` → `createRules` → `checkResult` → `createFinding` → `Finding.create()`, including that the controller never runs when validation fails.
- **What I verified:** I sent an invalid request (`{"title":""}`) and got exactly the predicted `400 Validation failed` with errors for title, severity and affectedAsset. One detail was wrong: Code0 gave "duplicate key" as an example database error, but `Finding.js` has no unique fields, so that can't happen here (a lost connection, which returns a 500, is the realistic case).
- **Outcome:** a clear picture of the request lifecycle and of why there are two validation layers (express-validator, then the Mongoose schema).

### 2. Writing a missing test
- **Asked Code0:** to add a test that a `PUT` with a description over 2000 characters returns 400 and leaves the database unchanged.
- **How it helped:** it read the existing test file and added a test in the same style (Supertest + `node:assert`, reusing the shared fixture), checking both the response and the stored document.
- **What I verified:** I reviewed the diff and ran `npm test`: 22/22 passing.
- **Outcome:** the update endpoint's description limit is now covered (before, only the title limit was tested).

### 3. Code review → finding and fixing a real bug
- **Asked Code0:** to review `validateFinding.js` and `findingController.js` for missing edge cases and security problems.
- **What I rejected:**
  - Its main recommendation, "this probably runs on Express 4, so wrap every controller in try/catch", was **wrong**: `package.json` and the installed package are Express 5.3, which forwards errors from async handlers automatically.
  - Its ReDoS warning was also wrong: `escapeRegex` turns the search into plain text, so there's nothing to backtrack on.
  - XSS is already handled, because React escapes text.
  - Extra field whitelists, 409 for duplicates, i18n and ETags weren't needed or were out of scope. Rate limiting was a fair point and is now listed under Known limitations.
- **What it uncovered:** its point about large request bodies made me test a 200 KB request. The server answered **500 "Something went wrong"** instead of **413**. That's a real bug: the error handler sent every unknown error to the generic 500 branch.
- **The fix:** I asked Code0 to keep existing 4xx statuses in the error handler and add a test. Its **first attempt broke the existing invalid-JSON test**: body-parser's parse error is also a 4xx, so the new check caught it first and lost the custom message. The test suite caught the regression, and the checks were reordered so the specific errors are handled first.
- **What I verified:** 23/23 tests pass. Against the running server, a 200 KB body now returns `413` and invalid JSON still returns `400 Request body is not valid JSON`.

### 4. Understanding the stale-response guard in the frontend
- **Asked Code0:** what problem `latestLoad` in `frontend/src/hooks/useFindings.js` solves.
- **How it helped:** it explained the race condition: when filters change quickly, an older, slower request can finish after a newer one and overwrite the list with stale results. It also pointed out that the guard stops an old request from turning off the loading indicator while a newer one is still running.
- **What I verified:** the explanation matches the code. Code0 claimed the race is covered by `frontend/src/hooks/useFindings.test.js`, but **that file doesn't exist**, so nothing tests this race directly. In practice the risk is also reduced by the 300 ms search debounce in `FilterBar`.
- **Outcome:** I can explain why the guard exists, and a dedicated test for it is a known gap.

### What I learned about working with an AI assistant
- Code0 was most useful for **reading code and explaining how it fits together**, and for **writing small, focused tests** in the existing style.
- It **stated guesses as facts**: the Express version, a test file that doesn't exist, "duplicate key" errors. Every one of these was caught by checking `package.json`, the file tree or the running server.
- **Good tests made the AI safer to use**: its first error-handler fix looked reasonable but broke existing behaviour, and the suite caught it immediately.
