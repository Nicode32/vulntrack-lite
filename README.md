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
│   └── tests/findings.test.js     21 API tests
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
cd backend  && npm test    # 21 tests: every endpoint, validation, filters, summary, error cases
cd frontend && npm test    # 20 tests: form validation, API client errors, main user flows
```

The backend tests start a temporary in-memory MongoDB, so they never touch your real data (the first run downloads a MongoDB binary, about 1 to 2 minutes).

What is covered:

- **API responses**: status codes and body shape for every endpoint, including 400/404 paths.
- **Database operations**: after create/update/delete, the tests read MongoDB directly to confirm the change really happened (or, for invalid updates, did *not* happen).
- **Security-relevant cases**: clients cannot set `_id`/`createdAt` or unknown fields; regex characters in search are treated as text; malformed JSON returns 400 instead of 500.
- **UI flows**: create, mark fixed, edit, delete with confirmation (and cancelling it), filtering, empty state, server-down banner with retry, server validation errors shown on the right field.

Manual end-to-end check (done in a real browser against local MongoDB): create → counts go up and form clears → mark fixed → open count goes down → delete with confirm → finding is gone. No console errors or failed requests.

### Bugs found and fixed during testing

| Bug | How it was found | Fix |
|---|---|---|
| "Newest first" order was sometimes wrong | API test created 3 findings quickly; two had the same `createdAt` millisecond and came back in random order | Sort by `{ createdAt: -1, _id: -1 }`: MongoDB ids increase over time, so they break ties |
| A search like `a(b` would crash the query, and `.*` would match everything | Writing the search endpoint test for special characters | User text is escaped before being turned into a regular expression |
| Fast typing in search could show results for an *old* search term | Reasoning about out-of-order responses | Debounced search (300 ms) + the hook ignores any reply that isn't from the latest request |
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
- **Delete is permanent**: there is no undo or audit history of who changed what.
- The frontend is only served by the Vite dev server or as static files from `npm run build`; there is no production deployment config.

## AI development experience (Code0)

> **TODO (Niharika): fill this section in from your own Code0 sessions before submitting.**
> The email asks for 3–5 *real* activities: what you asked Code0, how it helped, what **you** checked yourself, and the outcome. Don't submit the placeholders below. Replace each one with what actually happened.

<!--
Template for each activity (delete this comment when done):

### 1. <Short name, e.g. "Understanding the request flow">
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified myself:** … (e.g. ran `npm test`, tried it in the browser, read the Express docs)
- **Outcome:** …

Ideas for good activities in this codebase:
- Ask Code0 to explain how a request travels route → validation → controller → error handler, then verify by sending a bad request and watching which part answers.
- Ask Code0 to review validateFinding.js for missing edge cases; verify any suggestion with a new test.
- Ask Code0 to generate an extra test (e.g. PUT with an over-long description); run it and check it fails before/passes after.
- Ask Code0 why the list is sorted by { createdAt: -1, _id: -1 } and whether that is reliable; check against the MongoDB ObjectId docs.
- Ask Code0 to refactor or explain the "ignore stale replies" logic in useFindings.js; verify with the App tests.
-->

### 1. …

### 2. …

### 3. …
