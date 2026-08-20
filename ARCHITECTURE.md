# Architecture

## Overview

```
React Client (Vite, TypeScript)
        │  REST/JSON over HTTPS, Bearer JWT
        ▼
Express Server (TypeScript)
        │  Mongoose
        ▼
MongoDB (Users, Documents)
```

The client is a single-page app that talks to the server exclusively through a versioned-by-convention REST API under `/api`. The server holds all business logic and authorization; the client never trusts its own UI state as a security boundary.

## Frontend

- **Routing** (`react-router-dom`): `/login`, `/` (dashboard), `/documents/:id` (editor). A `ProtectedRoute` wrapper redirects to `/login` when there's no session.
- **Auth state** (`AuthContext`): holds the JWT in `localStorage`, exposes `login`/`logout`, and hydrates the current user via `GET /api/auth/me` on load.
- **API client** (`services/api.ts`): a single Axios instance that attaches the bearer token to every request and centralizes error-message extraction (`getErrorMessage`) so pages can show a useful string instead of a raw stack.
- **Editor** (`editor/TiptapEditor.tsx`): a TipTap instance wrapping StarterKit + Underline + Placeholder. It's `React.memo`'d and its extensions array is a module-level constant — both exist to keep the editor's DOM fully insulated from unrelated re-renders of the parent page (see "Editor persistence" below for why this mattered).
- **Autosave** (`hooks/useAutosave.ts`): debounces saves ~900ms after the last edit and exposes a `status` (`idle | pending | saving | saved | error`) that the editor header renders directly.

## Backend

- **Layering:** `routes` → `controllers` → `services`/`validators`/`models`. Controllers stay thin; validation lives in Zod schemas (`validators/`), and document access rules live in one shared helper (`services/documentAccess.ts`) rather than being re-implemented per route.
- **Auth middleware** (`middleware/auth.ts`): verifies the JWT and attaches `req.userId`; every document route runs behind it.
- **Error handling** (`middleware/errorHandler.ts`): a single Express error handler maps `ZodError` → 400 with field-level details, `ApiError` → its status code, Mongoose `CastError` (e.g. a malformed ObjectId) → 400, and anything unexpected → 500. Controllers throw; they don't format responses themselves.

## Database Design

**User**: `name`, `email` (unique, indexed), `passwordHash` (bcrypt, `select: false` so it's never accidentally returned).

**Document**: `title`, `content` (TipTap JSON, stored as `Mixed`), `ownerId` (indexed), `sharedWith: [{ userId, permission }]` (only `editor` is a supported permission for this assignment). Indexes on `ownerId` and `sharedWith.userId` support the two dashboard queries (owned docs, shared-with-me docs) without a collection scan.

## Authentication

Login checks email + bcrypt-compared password and returns a JWT (7-day expiry) containing the user id. The client stores it in `localStorage` and sends it as `Authorization: Bearer <token>` on every request. This is intentionally lightweight — see Tradeoffs in the README — but it's still real enough that the server always knows who's asking, which is what authorization needs.

## Authorization

Every document-touching route funnels through `getDocumentForUser(documentId, userId)` in `services/documentAccess.ts`, which:

1. Validates the id is a well-formed ObjectId (400 if not).
2. Loads the document (404 if missing).
3. Returns `{ document, role: 'owner' | 'editor' }` if the requester owns it or is in `sharedWith`; otherwise throws a 403.

Owner-only actions (delete, share) call `assertOwner(role)` on top of that. This keeps the rule "owners can do everything, shared editors can read/edit but not delete/share/re-own" in exactly one place, so a route can't accidentally skip a check — there's nowhere else to put document-access logic. The frontend also hides owner-only buttons (delete/share) for non-owners, but that's UX, not security: the tests in `server/src/tests/documents.test.ts` verify the 403s happen at the API layer regardless of what the UI shows.

## Editor Persistence

Content is stored as TipTap's native JSON representation (`editor.getJSON()`), not HTML — this avoids a lossy HTML↔JSON round-trip and is what TipTap re-hydrates directly via `editor.commands.setContent()`/the `content` option.

One subtlety worth documenting: the autosave status must not show "Saved ✓" while a newer edit is still sitting in the debounce buffer. Early on, `scheduleSave()` only flipped status to `saving`/`saved` once the debounced timer actually fired — so if a title-rename's immediate save (`saveNow()`) had *just* finished and the status was showing "Saved ✓", a user (or an automated test) could reasonably act on that "Saved ✓" while a content edit typed moments later was still waiting out its 900ms debounce window. A reload in that window would load stale content. The fix: `scheduleSave()` now flips status to a `pending` state the instant a change is queued, so "Saved ✓" only ever reflects a save that has actually completed with the latest content. The hook also flushes a pending save on unmount/`beforeunload` instead of silently dropping it.

## File Import

The browser reads the uploaded file as text (`File.text()`) and posts `{ filename, content }` as JSON to `POST /api/documents/import`. The server re-validates extension, emptiness, and size (never trusting the client-side check alone), then converts:

- `.txt` → one paragraph per line
- `.md` → a small hand-rolled converter recognizing `#`/`##` headings, `-`/`*` bullet lists, and numbered lists; everything else becomes plain paragraphs

Both converters produce TipTap JSON directly, so an imported document is immediately editable like any other.

## Sharing

`POST /api/documents/:id/share` (owner-only) resolves the target by email, then rejects: sharing with a nonexistent user (404), with yourself (400), or a duplicate share (409). On success it appends `{ userId, permission: 'editor' }` to `sharedWith`. The dashboard's "Shared With Me" list is a separate query (`sharedWith.userId: currentUser`) that also resolves each document's owner name for the "Shared by …" label.

## Key Tradeoffs

We intentionally used lightweight authentication and seeded accounts because the assignment prioritizes collaborative document functionality over production identity infrastructure — real OAuth would add setup friction for a reviewer without demonstrating anything about document editing, sharing, or authorization. Similarly, there's no real-time collaboration engine (no WebSockets, no CRDT): the assignment's golden path is single-user editing with debounced autosave and last-write-wins sharing, which is what a REST API with polling-free autosave already covers well.
