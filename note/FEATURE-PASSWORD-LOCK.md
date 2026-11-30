# Password-protected notes

A note can be protected with its own password from the note editor.

## User behaviour

- Choose Password protection in the editor and enable the lock.
- Enter and confirm a note password. The current UI requires at least 4 characters.
- A locked note displays a lock indicator and hides its content/attachments in the normal note card.
- Opening, editing, deleting or pinning a locked note prompts for its password.
- The owner can change or remove the lock after providing the current password.
- Search may match a locked note's title but does not search its hidden content.
- A folder containing locked notes cannot be deleted until those locks are removed.

The starter note named Private diary may be available in a development/demo workspace depending on the local data version. Do not rely on a fixed demo password for a real account.

## Implementation

- src/utils/passwordLock.js creates and verifies the per-note password hash and random salt.
- src/components/PasswordDialog.jsx displays the unlock prompt.
- src/hooks/useNoteAccess.js checks access before open, delete and pin actions.
- src/components/NoteEditor.jsx and src/hooks/useNoteEditor.js manage lock settings.

## Security limitation

The password-lock check is implemented in the browser using PBKDF2-SHA256 and a per-note salt. The workspace API stores the note data, including its lock metadata, as part of the user's workspace payload. This is **not server-side encryption**: the backend does not encrypt the note content with the note password, and an account owner or database/API administrator with workspace access can retrieve the content. Do not describe this feature as end-to-end encryption or a substitute for server-side access control.

Locked notes cannot be shared through the current sharing API.
