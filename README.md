# TaskFlow

A production-quality task management frontend built as a take-home engineering assignment. Features authentication, project management, and a drag-and-drop Kanban board — all backed by a fully functional in-browser mock API (no server required).

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Getting Started](#getting-started)
   - [Prerequisites](#prerequisites)
   - [Run with Node (recommended for dev)](#run-with-node-recommended-for-dev)
   - [Run with Docker](#run-with-docker)
6. [Test Credentials](#test-credentials)
7. [How the Mock API Works](#how-the-mock-api-works)
8. [API Reference](#api-reference)
9. [Architecture Decisions](#architecture-decisions)
10. [What I'd Do With More Time](#what-id-do-with-more-time)

---

## Overview

TaskFlow lets teams register, create projects, and manage tasks across a **12-status Kanban board**. It is a **frontend-only** submission built against the mock API spec from Appendix A of the assignment.

There is no backend server. All API calls are intercepted in-browser by **Mock Service Worker (MSW)** — the same Axios client that would talk to a real Go API in production talks to the mock with zero code changes.

---

## Features

| Feature | Details |
|---|---|
| Authentication | Register / login with JWT stored in `localStorage`, persists across refreshes |
| Protected routes | Unauthenticated users are redirected to `/login` automatically |
| Projects | Create, view, edit name/description, delete. 4 seed projects with 10 tasks each |
| Kanban board | **12-status** horizontally-scrollable board with drag-and-drop between any column |
| Drag-and-drop | Drag task cards between columns; optimistic UI with auto-revert on error |
| Task detail page | Backlog-style full page — inline title/description editing, property sidebar |
| Activity log | Status, priority, assignee changes auto-logged: *"Alice changed status: Open → Resolved"* |
| Comments | Add and delete comments on any task; merged with activity in a unified timeline |
| Filters | Filter board by any of the 12 statuses or by assignee |
| Progress tracking | Completion percentage bar and status counts on the project header |
| Dark mode | Toggle in the navbar; preference persists via `localStorage` |
| Overdue indicators | Tasks past their due date show a warning pill |
| Responsive layout | Works on mobile, tablet, and desktop |

### 12 task statuses
Open · In Progress · In Review · In QA · QA Tested · Resolved · Reopen · Not a Bug · Deferred · Duplicate · Moved to Prod · Closed

---

## Tech Stack

| Layer | Library / Tool | Version | Why |
|---|---|---|---|
| Framework | React + TypeScript | 19 / TS 6 | Strongly typed component model |
| Build tool | Vite | 8 | Sub-second HMR, first-class TS support |
| Routing | React Router | v7 | File-based and nested routing |
| Server state | TanStack Query | v5 | Caching, background refetch, optimistic mutations |
| Client state | Zustand | v5 | Tiny, persist-middleware for auth state |
| Styling | Tailwind CSS | v3 | Utility-first with HSL design tokens for theming |
| Mock API | MSW | v2 | Network-layer interception — real `fetch` calls, no extra server |
| Drag-and-drop | @dnd-kit | v6/v10 | Accessible, pointer-sensor, works on touch |
| HTTP client | Axios | v1 | Interceptors for JWT injection and error normalisation |

---

## Project Structure

```
TaskFlow/
├── frontend/
│   ├── public/
│   │   └── mockServiceWorker.js      # MSW service worker (auto-generated)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   └── Navbar.tsx        # Top nav with logo, dark mode toggle, user avatar
│   │   │   ├── projects/
│   │   │   │   └── ProjectForm.tsx   # Create / edit project form
│   │   │   ├── tasks/
│   │   │   │   ├── TaskBoard.tsx     # 12-column Kanban with horizontal scroll + DnD
│   │   │   │   └── TaskModal.tsx     # Create task modal
│   │   │   └── ui/                   # Hand-rolled primitive components
│   │   │       ├── badge.tsx         # StatusBadge, PriorityBadge (driven by taskConfig)
│   │   │       ├── button.tsx
│   │   │       ├── modal.tsx
│   │   │       ├── spinner.tsx
│   │   │       └── ...
│   │   ├── lib/
│   │   │   ├── api.ts                # Axios client + typed API methods
│   │   │   ├── taskConfig.ts         # Single source of truth for all status/priority display config
│   │   │   └── utils.ts              # cn(), formatDate(), formatRelativeTime(), isOverdue()
│   │   ├── mocks/
│   │   │   ├── data.ts               # 4 users, 4 projects, 40 tasks, comments, activities
│   │   │   ├── browser.ts            # MSW worker setup
│   │   │   └── handlers/
│   │   │       ├── auth.ts           # POST /auth/register, /auth/login
│   │   │       ├── projects.ts       # CRUD /projects, /projects/:id
│   │   │       └── tasks.ts          # CRUD tasks, comments, activity log endpoints
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── ProjectsPage.tsx
│   │   │   ├── ProjectDetailPage.tsx # Board + filters + project stats
│   │   │   └── TaskDetailPage.tsx    # Inline editing + sidebar + activity timeline
│   │   ├── store/
│   │   │   └── auth.ts               # Zustand auth store with localStorage persistence
│   │   ├── types/
│   │   │   └── index.ts              # All TS types: User, Project, Task, Comment, ActivityEntry
│   │   ├── App.tsx                   # Router, QueryClient, dark mode state
│   │   ├── index.css                 # Tailwind directives + HSL design tokens
│   │   └── main.tsx                  # Starts MSW worker → ReactDOM.createRoot
│   ├── Dockerfile                    # Multi-stage: Node build → nginx serve
│   ├── nginx.conf                    # SPA fallback + static asset cache headers
│   └── vite.config.ts
├── docker-compose.yml
├── .env.example
└── README.md                         # ← you are here
```

---

## Getting Started

### Prerequisites

| Option | Requires |
|---|---|
| Node (dev mode) | Node.js 20 or later, npm 9 or later |
| Docker | Docker Desktop (any OS) |

Verify your Node version:
```bash
node -v   # should print v20.x.x or higher
```

---

### Run with Node (recommended for dev)

This is the fastest way to get started. Hot Module Replacement (HMR) means every file save is reflected in the browser instantly.

```bash
# 1. Clone the repository
git clone https://github.com/your-name/taskflow
cd taskflow

# 2. Install dependencies
cd frontend
npm install

# 3. Start the dev server
npm run dev
```

The app is now running at **http://localhost:3000**

> **First load:** You will see a brief console message `[MSW] Mocking enabled` — this confirms the service worker has registered and will intercept all API calls. If you see a `Could not find a handler` warning for any route, open an issue.

Other useful commands:

```bash
# Type-check + production build (outputs to frontend/dist/)
npm run build

# Preview the production build locally
npm run preview

# Run the linter
npm run lint
```

---

### Run with Docker

This uses the two-stage Dockerfile (Node build → nginx runtime) and serves the production build.

```bash
# 1. Clone the repository
git clone https://github.com/your-name/taskflow
cd taskflow

# 2. Copy the environment file (edit FRONTEND_PORT if 3000 is taken)
cp .env.example .env

# 3. Build the image and start the container
docker compose up --build

# The app is available at http://localhost:3000
# Stop with Ctrl-C, or in detached mode:
docker compose up --build -d
docker compose down
```

The `docker-compose.yml` at the root builds `./frontend/Dockerfile` and maps container port 80 to `${FRONTEND_PORT}` (default 3000).

> MSW runs in **both dev and production** (Docker). The service worker is bundled into the production build and copied into the nginx `html/` root, so `docker compose up` works fully out of the box with no backend required.

---

## Test Credentials

Four seed users are pre-loaded. Use any of them:

| Name | Email | Password |
|---|---|---|
| Alice Seed | test@example.com | password123 |
| Bob Chen | bob@example.com | password123 |
| Carol Diaz | carol@example.com | password123 |
| Dave Park | dave@example.com | password123 |

You can also register a new account via the Register page.

The seed data includes:
- **4 projects** — Website Redesign, Mobile App v2, Backend API Refactor, Design System
- **40 tasks** across all 12 statuses with real descriptions
- **12 comments** and **16 activity log entries** pre-populated

> Data resets on page refresh (in-memory store). Auth token persists in `localStorage` so you stay logged in.

---

## How the Mock API Works

The mock API is built with **MSW v2** (Mock Service Worker). Here's what happens end-to-end:

1. `src/main.tsx` imports and starts the MSW worker before mounting React (runs in both dev and production).
2. The browser registers `public/mockServiceWorker.js` as a service worker on `localhost`.
3. Every `fetch` or XHR request your Axios client makes is intercepted by that worker.
4. The worker matches the request URL against the handlers in `src/mocks/handlers/` and returns a `Response` object — with correct HTTP status codes, JSON bodies, and headers.
5. From Axios's perspective it received a real HTTP response. No code changes are needed to swap the mock for a real backend.

**Token format:** For the demo, tokens are `mock.<base64-payload>.sig`. The payload is `{ user_id, email, exp }`. The handlers validate the token on every protected request and return `401` if it is missing or expired (24-hour TTL).

**In-memory store:** `src/mocks/data.ts` holds `users[]`, `passwords{}`, `projects[]`, and `tasks[]` as module-level arrays. Mutations (`push`, `splice`, object spread) modify these arrays directly. The data is seeded once on module import and resets when the page is refreshed.

---

## API Reference

All requests target `http://localhost:4000` and are intercepted by MSW in dev mode.

### Auth

| Method | Endpoint | Auth required | Description |
|---|---|---|---|
| `POST` | `/auth/register` | No | Create account. Body: `{ name, email, password }`. Returns `{ token, user }`. |
| `POST` | `/auth/login` | No | Sign in. Body: `{ email, password }`. Returns `{ token, user }`. |

### Projects

| Method | Endpoint | Auth required | Description |
|---|---|---|---|
| `GET` | `/projects` | Yes | List projects the current user owns or is assigned tasks in. |
| `POST` | `/projects` | Yes | Create a project. Body: `{ name, description? }`. |
| `GET` | `/projects/:id` | Yes | Get project details including its full tasks array. |
| `PATCH` | `/projects/:id` | Yes | Update name or description. Owner only — returns `403` otherwise. |
| `DELETE` | `/projects/:id` | Yes | Delete project and cascade-delete all its tasks. Owner only. Returns `204`. |

### Tasks

| Method | Endpoint | Auth required | Description |
|---|---|---|---|
| `GET` | `/projects/:id/tasks` | Yes | List tasks. Supports `?status=<status>` and `?assignee=<uuid>` query params. |
| `POST` | `/projects/:id/tasks` | Yes | Create a task. Body: `{ title, description?, priority?, assignee_id?, due_date? }`. |
| `PATCH` | `/tasks/:id` | Yes | Update any field. Auto-logs activity on status/priority/assignee change. |
| `DELETE` | `/tasks/:id` | Yes | Delete task + its comments + activity. Returns `204`. |
| `GET` | `/tasks/:id/comments` | Yes | List comments for a task, sorted by time. |
| `POST` | `/tasks/:id/comments` | Yes | Add a comment. Body: `{ body }`. |
| `DELETE` | `/comments/:id` | Yes | Delete own comment. Returns `204`. |
| `GET` | `/tasks/:id/activity` | Yes | List activity log entries for a task, sorted by time. |

### Error responses

```json
// 400 — validation failed
{ "error": "validation failed", "fields": { "email": "is required" } }

// 401 — missing or invalid token
{ "error": "unauthorized" }

// 403 — authenticated but not allowed
{ "error": "forbidden" }

// 404 — resource does not exist
{ "error": "not found" }
```

All protected endpoints require:
```
Authorization: Bearer <token>
```

---

## Architecture Decisions

### Why MSW instead of json-server?
json-server needs a separate process and a static `db.json`. MSW intercepts at the network layer inside the browser with zero extra processes. The handlers are TypeScript, so they get full type safety and can implement real business logic (ownership checks, cascading deletes, token validation). Switching to a real backend requires deleting `src/mocks/` and updating the `BASE_URL` — nothing else changes.

### Why TanStack Query for optimistic UI?
The spec requires task status changes to update immediately before the API responds. TanStack Query's `onMutate` / `onError` lifecycle gives us snapshot-and-restore optimistic updates in ~10 lines, without any custom reducer or context. The drag-and-drop also updates the query cache live while dragging (via `handleDragOver`) so the UI never flickers.

### Why Zustand for auth state?
Auth is global singleton state that never needs to be co-located with a component. Zustand's `persist` middleware syncs it to `localStorage` automatically, so the user stays logged in across page refreshes. The Axios interceptor reads `localStorage` directly (not the store), so it works even before React hydrates.

### Why hand-rolled UI components instead of shadcn/ui?
Keeping the dependency count low and demonstrating that I can build reusable primitives from scratch. Every component (`Button`, `Input`, `Modal`, etc.) is a thin wrapper around a native HTML element with Tailwind classes driven by HSL CSS variables — the same pattern shadcn/ui uses internally.

### Centralised `taskConfig.ts`
All 12 status display properties (label, color, dot, badge class, column class, icon) live in one object. `StatusBadge`, `TaskBoard`, `TaskDetailPage`, and `ProjectDetailPage` all import from it. Adding or renaming a status requires editing exactly one file.

### Activity log auto-generation
The `PATCH /tasks/:id` MSW handler compares old vs new values for `status`, `priority`, and `assignee_id`. On any change it pushes an `ActivityEntry` into the in-memory `activities[]` array. The task detail page fetches both `/comments` and `/activity` in parallel, merges and sorts by timestamp, and renders a unified timeline — comments with avatars and full text, activity events as compact system messages.

### What was intentionally left out

| Thing | Reason |
|---|---|
| Backend (Go API) | Frontend-only role; MSW covers the full contract |
| Database / migrations | No backend; in-memory store covers the demo |
| Pagination | Not in the spec; would add `?page=&limit=` to list endpoints |
| Real-time (SSE/WebSocket) | Needs a backend; marked optional in the spec |
| Test suite | Time-boxed; focused on correctness of core flows |
| Error boundary | Worth adding but not required for the demo scope |

---

## What I'd Do With More Time

**Testing**
- Unit tests with Vitest + React Testing Library for the auth forms, TaskBoard optimistic logic, and filter behaviour.
- E2E tests with Playwright covering: register → create project → add task → drag to done → logout → login persists.

**Features**
- Infinite scroll / cursor pagination on the projects list.
- SSE or WebSocket for real-time task updates across collaborators.
- "Invite member" flow so the assignee list is dynamic rather than pulled from a static array.
- Keyboard navigation in the Kanban board (arrow keys to move cards between columns, per WCAG 2.1).
- Toast notifications for background refetch updates ("3 tasks updated").

**Engineering**
- React `ErrorBoundary` to catch unexpected render errors and show a recovery screen instead of a blank page.
- Silent JWT refresh flow — detect token expiry client-side, redirect to login with a `?next=` param, and restore the user's location after re-auth.
- `msw` handlers extracted into a proper integration test setup so the same mocks power both the browser demo and Playwright tests.
- Bundle analysis and code-splitting by route so the login page doesn't ship the Kanban board code.
