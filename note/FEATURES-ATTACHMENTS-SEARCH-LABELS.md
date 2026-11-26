# Note App - Attachments, Search, Sorting and Labels

## Features added
- Notes accept multiple image, video and general file attachments.
- Attachments are shown in the editor before saving and can be removed.
- Each attachment is limited to 10 MB in this browser-only implementation.
- Notes can have zero, one or many labels.
- Labels can be added, renamed and deleted from the sidebar.
- Live search scans both note titles and note content with a 300 ms delay.
- Notes are sorted with pinned notes first. Pinned notes are ordered by most recently pinned; unpinned notes are ordered by most recently modified, then created.

## Important storage note
This implementation stores attachment contents as browser data URLs in React state only. Like the existing note list, notes and attachments are not yet saved to the local Express backend and will reset when the page reloads. This keeps the feature self-contained while the current project still has only account API endpoints. The next backend step should add a notes API and file-upload endpoint, with a matching provider interface so a future real backend can replace it.

## Run
```bash
npm install
npm run dev:all
```
