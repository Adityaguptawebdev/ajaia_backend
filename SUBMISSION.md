# Ajaia Assignment Submission

## Live Application
PLACEHOLDER

## Source Code
PLACEHOLDER

## Test Accounts

Aditya:
aditya@test.com
Test@123

Rahul:
rahul@test.com
Test@123

## Features Completed

- Document creation
- Document editing
- Rich text formatting (bold, italic, underline, H1/H2, bullet/numbered lists, undo/redo)
- Persistence (debounced autosave, survives refresh/reopen)
- File import (.txt, .md)
- Sharing (editor permission, backend-enforced)
- Authorization (owner vs. editor vs. no-access, enforced server-side)
- Automated tests (7 passing Supertest API tests)

## Intentionally Deprioritized

- Real-time collaboration
- Comments
- Version history
- Google OAuth
- Advanced permissions (only a single "editor" share level exists)

## Known Limitations

- Sharing is last-write-wins if two people edit the same document at the same time — there's no conflict resolution or live presence.
- No confirmation email or invite flow for sharing; the target user must already exist as a seeded account.
- The Markdown importer supports a practical subset (headings, bullet/numbered lists, paragraphs), not full CommonMark.
- No password reset / account management flows — accounts are seed-only for this assignment.

## What I Would Build Next

With another 2-4 hours: a "last edited by" attribution shown in the editor header when a shared document has been touched by someone other than the current viewer, a simple version-history list (even just a periodic snapshot rather than full diffing), and tightening the Markdown importer to handle nested lists and basic inline formatting (bold/italic) instead of only block-level structure.
