# Attachments, search, sorting and labels

This document describes the current React notes workspace and how its data is saved.

## Attachments

- A note can contain multiple image, video or general file attachments.
- Attachments can be added in the editor, previewed before saving and removed.
- The backend validates each attachment's reported size up to 10 MiB.
- Attachments are included in the workspace JSON payload; they are not uploaded to a separate object/file-storage service.
- The backend limits a workspace payload to 40 MiB. Large attachments can exceed PHP request limits, MySQL max_allowed_packet or memory limits before reaching the application validation.

## Labels

- Notes can have zero, one or multiple labels.
- Labels can be added, renamed and deleted in the sidebar.
- Deleting a label removes its ID from notes in the workspace.

## Search and sorting

- Live search scans note titles and content with a short debounce.
- Pinned notes appear before unpinned notes.
- Pinned notes are ordered by most recently pinned; other notes are ordered by most recently updated/created.
- Grid and list views are available.
- Label filters can be combined with text search.

## Persistence

The frontend sends the user's folders, notes, labels and theme as a workspace snapshot to Laravel. Laravel stores one JSON payload and a revision number per account in MySQL. The browser also stores a local copy in IndexedDB for offline use.

The API rejects a save made with an outdated revision using HTTP 409. The app keeps the local pending workspace and offers backup/conflict handling instead of automatically merging changes.

## Sharing interaction

Sharing is limited to saved, unlocked notes. Recipients can read a shared note; edit permission allows title/content edits. The current share response does not provide a full editable attachment workflow for recipients.

## Limits

- IndexedDB data is not encrypted. Use trusted devices.
- Offline synchronization runs while the app is open or on the next launch, not as a background server process.
- Simultaneous browser tabs are not supported.
- Attachments are embedded in JSON, not stored in a dedicated file service.
- Locked-note passwords are checked client-side; they do not encrypt the server's workspace payload.
