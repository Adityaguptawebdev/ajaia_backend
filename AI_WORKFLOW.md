# AI Workflow

## AI Tools Used

- Claude (Claude Code)

## Where AI Helped

- **Scaffolding**: generating the initial Express + TypeScript backend structure (routes/controllers/services/validators/middleware) and the Vite + React + TypeScript + Tailwind frontend, wired to match the assignment spec directly rather than a generic template.
- **API implementation**: the document CRUD, sharing, and import endpoints, plus the centralized `getDocumentForUser` authorization helper.
- **Editor integration**: wiring TipTap (StarterKit + Underline + Placeholder) into a controlled React component with a debounced autosave hook.
- **Debugging**: root-causing a real autosave race condition (see below) through a mix of automated browser testing and network-level tracing, rather than guessing.
- **Test cases**: the Supertest suite covering document creation, sharing, and the two authorization-denial cases (private-document access, editor trying to delete/re-share).
- **README/ARCHITECTURE drafting**: first pass generated, then reviewed against what the code actually does.

## What I Changed / Rejected

- **Rejected multipart file uploads for import.** The assignment only needs `.txt`/`.md`, both plain text — reading the file client-side (`File.text()`) and posting `{ filename, content }` as JSON avoids pulling in `multer` and a disk/memory storage config for two text formats. Server still re-validates type/size/emptiness independently of the client.
- **Rejected the initial autosave status logic.** The first version only updated the "Saving…/Saved ✓" indicator when the debounced save actually fired. Automated browser testing surfaced a real bug from this: if a title rename (which saves immediately) had just finished and "Saved ✓" was showing, a content edit typed right after could still be sitting in its 900ms debounce window — reloading in that window would lose it, and the UI gave no indication anything was still pending. Fixed by flipping the status to `pending` the instant a change is queued, so "Saved ✓" only ever reflects a save that's actually landed, and by flushing a pending save on unmount/`beforeunload` instead of silently dropping it.
- **Added backend authorization the frontend-only version lacked.** Early passes hid the Share/Delete buttons for non-owners in the UI but didn't double check ownership server-side on every route. That was tightened so `getDocumentForUser` is the single, mandatory path every document route goes through — there's no route that only checks in the controller by hand.
- **Simplified the Markdown importer.** Rather than pulling in a full Markdown parser dependency, a small hand-rolled converter handles the subset the assignment actually needs (headings, bullet/numbered lists, paragraphs) directly into TipTap JSON.
- **Changed generated UI copy/spacing in a few places** (toolbar icon sizing, empty-state wording, badge colors) to match the mockups in the assignment brief more closely than the first pass.

## Verification

- **Automated backend tests**: `npm test` (Vitest + Supertest against an in-memory MongoDB) — 7 tests, all passing, covering document creation, sharing, and authorization denials.
- **Manual + scripted end-to-end testing**: drove the actual running app (Vite dev server + Express dev server + a real MongoDB Atlas cluster, not mocks) with a headless-Chromium Playwright script through the full golden path: login → dashboard → create document → rename → format (bold/H1/bullet list) → autosave → reload → verify persistence → share with a second seeded user → log out → log in as that user → confirm the document appears under "Shared With Me" → edit it → confirm it saves. This is what actually caught the autosave race condition described above — a purely manual click-through at normal typing speed likely wouldn't have hit the exact timing window.
- **Unauthorized access testing**: confirmed via the API test suite (403 on a private document) and by navigating directly to a private document's URL as the non-owner, non-shared user in the browser — the frontend shows "You do not have access to this document" instead of leaking any content.
- **File import testing**: uploaded a `.txt` file through the UI and confirmed it created a new, immediately-editable document with the correct content.
- **Responsiveness**: checked the dashboard, editor, and login pages at a 390×844 mobile viewport. This caught a real bug — the sidebar was a fixed 256px column that left almost no room for content on a phone-width screen — fixed by turning it into a collapsible top-bar + slide-in drawer below the `sm` breakpoint.
- **Console/network check**: watched the browser console during all of the above; no unexpected errors (the only console entries were the browser's own "403 Forbidden" network log for the deliberate unauthorized-access test, which is expected).

Nothing here was claimed without actually running it — the test counts and pass/fail results above reflect real command output, not assumptions.
