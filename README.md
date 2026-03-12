# Lightweight Tracker – Weight & Calories

Lightweight full-stack app to track weight and daily calorie intake.  
Built as an alternative to overwhelming number of calorie/weight loss trackers out on the market today.

---

## Overview

**Problem**: People often want a very simple way to log weight and calories without committing to a full-blown fitness platform.  
**Solution**: A lightweight tracker that lets a single user:

- **Log entries** as either:
  - **Weight** (date + weight in kg), or
  - **Meal** (date + calories + optional note)
- **See a daily summary** combining:
  - Total calories per day
  - Latest logged weight per day
- **Review raw entries** and delete mistakes.

The app is intentionally small but demonstrates:

- A **React + TypeScript** frontend (Vite)
- A **Node + Express + SQLite** backend API
- Simple **data modeling**, **input validation**, and **error handling**

---

## Project structure

- `frontend/` – Vite React app (TypeScript)
  - `src/App.tsx` – main UI with **Weight** and **Calories** tabs
  - `src/App.css` – minimal but modern card‑based styling
- `backend/` – Node + Express API
  - `server.js` – Express server + SQLite schema and routes
  - `data.sqlite` – local SQLite database file (created at runtime)

---

## Getting started

### Prerequisites

- Node.js 18+ (20.x recommended)
- npm

From the `weight loss` project root:

### 1. Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Run the backend

```bash
cd backend
npm run dev
```

This starts the API at `http://localhost:4000`.

### 3. Run the frontend

```bash
cd frontend
npm run dev
```

Follow the URL that Vite prints (typically `http://localhost:5173`).

The frontend is configured to call the backend at `http://localhost:4000`.

---

## API design (backend)

Backend stack: **Node**, **Express**, **SQLite** (file‑based, zero external dependencies).

### Data model

Single table `entries`:

- `id` – integer primary key
- `date` – ISO date string (`YYYY-MM-DD`)
- `kind` – `'weight'` or `'meal'`
- `calories` – integer, used for `meal` entries
- `weight` – real, used for `weight` entries
- `note` – optional text
- `meal_type` – optional text, for meals: `'breakfast' | 'lunch' | 'dinner' | 'snack'`

This keeps the schema extremely simple while still modeling both weight and food logs.

### Routes

- **GET `/api/health`**
  - Simple health check: `{ "status": "ok" }`

- **GET `/api/entries`**
  - Returns all entries, newest date first.
  - Response: array of
    - `{ id, date, kind, calories, weight, note, mealType }`

- **POST `/api/entries`**
  - Request body:
    - Shared: `date: string`, `kind: 'weight' | 'meal'`
    - If `kind === 'weight'`: `weight: number` (kg)
    - If `kind === 'meal'`: `calories: number`, `mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'`
    - Optional: `note?: string`
  - Performs basic validation and returns the created entry.

- **PUT `/api/entries/:id`**
  - Updates an existing weight or meal entry with the same shape as `POST`.
  - Used by the frontend to support inline editing.

- **DELETE `/api/entries/:id`**
  - Deletes a single entry by id.
  - Returns `204` on success, `404` if not found.

### Key backend design decisions

- **SQLite instead of in‑memory or JSON**  
  Even for a tiny app, a real relational store shows how the backend would scale beyond a single process while still being easy to run.

- **Single `entries` table with `kind` discriminator**  
  Keeps schema minimal, but still clearly separates weight vs meal semantics.

- **No authentication / multi‑user support**  
  The focus is on clarity and end‑to‑end flow rather than auth and user management. This is an obvious next step for future work.

---

## Frontend design

Frontend stack: **React 19 + TypeScript + Vite**.

The UI is intentionally compact and focused on the core flows, split into **two tabs**:

- **Weight tab**
  - Date + weight (kg) + optional note.
  - Simple **trend chart** rendered as an inline SVG line chart with date labels and the latest weight highlighted.
  - Editable list of past weight entries (inline edit + save).

- **Calories tab**
  - Date + meal type (**breakfast / lunch / dinner / snack**) + free‑text description.
  - Calories field that can be filled manually or via a **“Quick estimate helper”**:
    - User types a food name (e.g. “egg”, “banana”, “chicken breast”).
    - A small built‑in lookup table maps a handful of common foods to approximate calories.
    - Clicking **Use estimate** copies that value into the calories field; the user can then adjust it (e.g. for portion size) before saving.
  - Per‑day calories view:
    - Date picker at the top of the panel.
    - Total calories for the selected day.
    - Entries grouped by meal type (breakfast / lunch / dinner / snack), each editable inline.

- **Daily summary**
  - Derived on the client from the raw entries:
    - Sum of calories per date
    - Latest weight recorded for each date
  - Sorted by date (newest first).

- **Raw entries list**
  - Shows each individual entry (date, kind tag, main value, optional note)
  - Per‑row delete button hooked to `DELETE /api/entries/:id`

### Key frontend design decisions

- **Client‑side aggregation**  
  With a small dataset, it is simpler and more flexible to aggregate calories and last weight in the client. For larger datasets this could move into dedicated summary API endpoints.

- **Minimal global state management**  
  The app uses local `useState` and `useEffect` only. For the scope of a single view, introducing heavier state solutions would not add much value.

- **“Pretty but simple” styling**  
  Styling is done in a single `App.css` file using modern card‑based layout and soft shadows, without pulling in a full design system. This keeps the repo light while still making the walkthrough visually appealing.

- **Food lookup helper kept intentionally small**  
  The “Quick estimate helper” uses a small, hard‑coded list of common foods with approximate calories. This keeps the project self‑contained and easy to run without API keys, while still showing how an estimation assistant could work. In a production setting this would likely be backed by a nutrition database or an LLM‑powered food parser.

---

## How it works end‑to‑end

1. The **frontend** loads and fetches existing entries from `GET /api/entries`.
2. The user **adds a new entry** via the form:
   - React validates numeric fields and builds a payload based on the selected type.
   - The app `POST`s to `/api/entries`.
3. The **backend**:
   - Validates required fields based on `kind`.
   - Inserts into the `entries` table in `data.sqlite`.
   - Returns the created row.
4. The **frontend** updates local state:
   - Adds the new entry into the list.
   - Recomputes the daily summary with total calories and latest weight.
5. If a user deletes an entry, the frontend calls `DELETE /api/entries/:id` and removes it from state on success.

---

## Tradeoffs and future improvements

- **Authentication & multi‑user support**
  - Currently single‑user and unauthenticated.
  - Next step: introduce a `users` table, associate entries with a user id, and add token‑based auth.

- **Richer analytics**
  - Add trend charts (e.g., weight over time, rolling average calories).
  - Consider moving some aggregations to the backend for efficiency.

- **Validation & UX polish**
  - More specific error messaging per field.
  - Inline success states and optimistic UI for deletion.

- **Deployment**
  - Containerize using Docker and add a simple `docker-compose.yml`.
  - Host backend and frontend behind a single origin to avoid CORS entirely.

---

## Publishing this project (GitHub repo)

To turn this into a public repo you can share for the take‑home submission, a typical workflow is:

1. Initialize git in the project root:

```bash
cd /path/to/weight\ loss
git init
```

2. Commit the current state:

```bash
git add .
git commit -m "Initial lightweight tracker demo"
```

3. Create a GitHub repo and push.

- Option A (GitHub CLI):

```bash
# requires https://cli.github.com/
gh repo create lightweight-tracker --public --source=. --remote=origin --push
```

- Option B (GitHub web):
  1. Create a new repo at https://github.com/new
  2. Follow the instructions under “…or push an existing repository from the command line”.

4. Confirm the repo is public and includes the README, `frontend/`, and `backend/`.


## Suggested demo script (video walkthrough)

When recording your 3–5 minute product walkthrough, focus on these points:

1. **Problem & high-level solution (0:00–0:45)**
   - What problem this app is solving (simple weight + calorie logging).
   - The key requirements you chose to support (weight logging, calorie logging, small UI, persistence).

2. **Frontend tour (0:45–2:30)**
   - Show the **Weight** tab: logging weight, seeing the small trend chart, editing and deleting entries.
   - Show the **Calories** tab: logging meals, using the quick estimate helper, and viewing per-day totals.

3. **Backend / architecture (2:30–3:30)**
   - Briefly explain the API (Express + SQLite) and how the frontend calls it.
   - Mention the schema decision (single `entries` table with a `kind` column).

4. **Tradeoffs & next steps (3:30–4:00)**
   - Mention what you would add with more time (authentication, analytics, multi-user support, proper validation, deployment).


---

Good luck with the submission — feel free to ask if you want another quick round of polish or a “scripted demo recording checklist” to follow while you record.

These are intentionally left out of the initial version to keep the project small, focused, and easy to review within the time constraints of the exercise.

