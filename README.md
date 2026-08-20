# Ajaia Docs — Backend

A lightweight collaborative document editor, inspired by Google Docs. Built as a take-home assignment for the Ajaia LLC AI-Native Full Stack Developer role.

This repo is the **backend** (Express + TypeScript + MongoDB API). The frontend lives in a separate sibling repo: [ajaia_frontend](https://github.com/Adityaguptawebdev/ajaia_frontend).

Log in → create a document → format text with a rich text editor → autosave persists your work → import a `.txt`/`.md` file → share a document with another user → they see and edit it too, with the backend enforcing who's allowed to do what.

## Features

- **Mock authentication** — email/password login against seeded users, JWT-based sessions
- **Dashboard** — "My Documents" and "Shared With Me" sections, with owner/shared badges and last-updated times
- **Rich text editing** — TipTap editor with bold, italic, underline, headings, bullet/numbered lists, undo/redo
- **Debounced autosave** — saves ~900ms after you stop typing, with a visible "Saving… / Saved ✓" indicator and a retry option on failure
- **Persistence** — content and formatting survive refresh/reopen, stored as TipTap JSON in MongoDB
- **File import** — upload a `.txt` or `.md` file to create a new document from it
- **Sharing** — share a document with another seeded user as an editor
- **Backend-enforced authorization** — ownership and sharing rules are checked server-side, not just hidden in the UI

## Tech Stack

**Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TipTap, Axios, Lucide React

**Backend:** Node.js, Express, TypeScript, MongoDB, Mongoose, Zod

**Testing:** Vitest, Supertest, mongodb-memory-server (backend API tests run against an in-memory MongoDB, not your real database)

## Project Structure

```
ajaia_backend/
├── src/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   ├── services/
│   ├── validators/
│   ├── utils/
│   ├── scripts/        seed script
│   ├── tests/
│   └── app.ts
├── README.md
├── ARCHITECTURE.md
├── AI_WORKFLOW.md
├── SUBMISSION.md
└── VIDEO_LINK.txt
```

## Local Setup

### Prerequisites

- Node.js 18+
- A MongoDB instance — either local (`mongod` running on `localhost:27017`) or a hosted cluster (e.g. MongoDB Atlas)

### 1. Clone and install

```bash
git clone https://github.com/Adityaguptawebdev/ajaia_backend.git
cd ajaia_backend
npm install
```

Clone [ajaia_frontend](https://github.com/Adityaguptawebdev/ajaia_frontend) as a sibling directory to run the full app.

### 2. Environment variables

Copy `.env.example` to `.env`:

```
MONGODB_URI=mongodb://127.0.0.1:27017/ajaia-docs
JWT_SECRET=change-this-to-a-long-random-string
PORT=4000
CLIENT_URL=http://localhost:5173
```

### 3. Seed the database

```bash
npm run seed
```

This creates two users and two documents (one shared, one private) — see [Seed Users](#seed-users) below.

### 4. Run

```bash
npm run dev   # http://localhost:4000
```

Then run the frontend from the `ajaia_frontend` repo (`npm run dev`, http://localhost:5173) and open that URL.

## Seed Users

| Name | Email | Password |
|---|---|---|
| Aditya Gupta | `aditya@test.com` | `Test@123` |
| Rahul Sharma | `rahul@test.com` | `Test@123` |

Aditya owns two documents: "Project Requirements" (pre-shared with Rahul as an editor) and an "Untitled Document" (private). Log in as Rahul to see the shared document under "Shared With Me" right away.

## Testing

```bash
npm test
```

Runs 7 automated API tests with Supertest against an in-memory MongoDB instance, covering:
- Document creation
- Sharing a document with another user
- Blocking a user with no access from reading a private document (403)
- Blocking a shared editor from deleting or re-sharing a document (owner-only actions)
- Rejecting shares to a nonexistent user or to yourself
- Login success/failure

## Supported File Types (Import)

```
.txt
.md
```

Markdown import does a basic conversion of headings (`#`, `##`), bullet lists (`-`/`*`), and numbered lists into the rich text editor's format. Files must be non-empty and under 1MB.

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for a deeper look at how the pieces fit together.

```
React Client  →  REST API  →  Express Server  →  MongoDB
```

## Tradeoffs

- **Mock authentication instead of OAuth.** Seeded users + JWT keep the focus on document functionality and authorization, not identity infrastructure. See [AI_WORKFLOW.md](AI_WORKFLOW.md) and ARCHITECTURE.md for the reasoning.
- **No real-time collaboration.** Documents are single-editor-at-a-time from the server's point of view; concurrent edits from two people are "last write wins" via autosave, not operationally merged (no CRDT/OT).
- **No version history.** Each save overwrites the stored content; there's no diff/undo-across-sessions.
- **DOCX import not implemented** — only `.txt` and `.md`, per the assignment's scope.
- **Import is done client-side + JSON body**, not multipart upload — the browser reads the file and posts its text content, which keeps the backend simpler for the two supported plain-text formats.

## Future Improvements

- Real-time collaboration (e.g. Yjs/CRDT-based)
- Version history / revision diffing
- Comments and suggestions
- Richer permission levels (viewer vs. editor)
- Google OAuth
