# Password-protected notes

Every note can have its own password, independent of all other notes.

## How it works
- In the note editor, open **Password protection** and choose **Lock with a password**. Enter and confirm a password (at least 4 characters).
- A locked note shows a 🔒 on its card. Its content and attachments are hidden.
- Opening (viewing / editing), deleting or pinning a locked note first shows a password dialog.
- **Change password** asks for the current password, then a new one. **Turn off protection** asks for the current password and removes the lock.
- Password changes are applied when you press Save / Create. Cancel discards them.
- Search matches the title of a locked note but never its content.
- A folder that contains locked notes cannot be deleted until their protection is turned off.

## Demo
"Private diary" in the Personal folder is locked with the password `1234`.

## Files
- `src/utils/passwordLock.js` – hashing (PBKDF2-SHA256, random salt per note) and verification
- `src/components/PasswordDialog.jsx` – reusable password dialog
- `src/hooks/useNoteAccess.js` – asks for the password before open / delete / pin
- `src/components/NoteEditor.jsx`, `Note.jsx`, `src/hooks/useNoteEditor.js`, `src/App.jsx` – updated

## Security note
Notes still live in browser memory only, so this is a UI-level lock: the password is never stored, but note content itself is not encrypted. For real protection, store and check the hash on the backend and encrypt locked content there.
