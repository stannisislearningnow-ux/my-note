# My Notes

A note-management app built with a React + Vite frontend and a Laravel 12 API. User accounts and note workspaces are stored in MySQL/MariaDB. The browser also keeps a per-account workspace copy in IndexedDB so the app can support offline edits.

## Features

- Account registration, login, logout, profile and avatar updates.
- Email verification, password reset and password changes.
- Notes, folders, labels, search, pinning and grid/list views.
- Attachments saved as part of the workspace data.
- Per-note password locks.
- Read-only and edit sharing between registered accounts.
- Account preferences for font size and default note color.
- Offline app-shell caching and local workspace storage with retry/conflict messaging.

## Technology

| Area | Technology |
|---|---|
| Frontend | React 19, Vite 6 |
| Backend | Laravel 12, PHP |
| Database | MySQL/MariaDB |
| Local database manager | XAMPP / phpMyAdmin |
| Browser offline storage | IndexedDB |
| Offline application shell | Service worker generated during Vite build |
| Public test URL | Cloudflare Quick Tunnel |

## Repository and local folder layout

The GitHub project contains the frontend and a tracked Laravel source folder:

~~~text
MyNote/
└── note/
    ├── public/
    ├── src/
    ├── back-end/              Laravel project source
    ├── package.json           Frontend dependencies/scripts
    ├── package-lock.json
    ├── vite.config.js         /api proxy to Laravel port 8000
    └── .env.example           Frontend API URL
~~~

For the team's Windows/XAMPP workflow, the runnable backend copy is placed outside the Git checkout:

~~~text
C:\xampp\htdocs\back-end\
    artisan
    app\
    bootstrap\
    config\
    database\
    routes\
    composer.json
~~~

The tracked source at note/back-end is the copy to use when setting up or updating C:\xampp\htdocs\back-end. Keep that local backend's .env and vendor/ on your computer; they are not committed.

## Quick start

Follow [BACKEND-SETUP.md](BACKEND-SETUP.md) for the full steps. In brief:

1. Start MySQL in XAMPP and create the note_app database.
2. Copy note/back-end to C:\xampp\htdocs\back-end.
3. Configure the Laravel .env file, install Composer dependencies, and run migrations.
4. Start Laravel at http://127.0.0.1:8000.
5. In the note frontend folder, set VITE_API_URL=/api, install npm dependencies, build, and run the Vite preview at http://localhost:5173.
6. To get a shareable public website URL, open a third terminal and run \`cloudflared tunnel --protocol http2 --url http://localhost:5173/\`. Open the HTTPS trycloudflare.com URL printed by Cloudflare.

The Vite server proxies \`/api\` requests to the Laravel server on port 8000. Keep MySQL, Laravel, Vite and Cloudflare Tunnel running while testing the public URL. Quick Tunnel URLs are temporary and change when restarted.

For email verification and password-reset links sent to users testing the public URL, set \`NOTE_FRONTEND_URL\` in the Laravel runtime \`.env\` to the current Cloudflare HTTPS URL and run \`php artisan config:clear\`. Update it again if Cloudflare issues a different URL next time.

For ordinary frontend development, use npm run dev. For service-worker/offline testing, use npm run build followed by npm run preview; the service worker is generated during the production build.

## Documentation

- [Backend setup with XAMPP](BACKEND-SETUP.md)
- [Upgrade an existing installation](UPGRADE.md)
- [Account and login gate](FEATURE-AUTH-GATE.md)
- [Account demo/testing guidance](ACCOUNT-DEMO.md)
- [Password-protected notes](FEATURE-PASSWORD-LOCK.md)
- [Attachments, search, sorting and labels](FEATURES-ATTACHMENTS-SEARCH-LABELS.md)

## Important implementation notes

- The API uses bearer tokens. The frontend stores the current token in browser local storage.
- The workspace is stored as a JSON payload per user in MySQL. The API returns a revision number and rejects stale workspace writes with HTTP 409.
- Offline workspace data is stored in IndexedDB and is not encrypted. Use trusted devices.
- Note password-lock verification is client-side; it is not server-side encryption.
- Sharing is online-only. Locked notes cannot be shared. Received shared-note attachments are not fully editable through the share endpoint.
- Attachments are stored within the workspace payload, not in a separate file-storage service. The API limits an attachment's reported size to 10 MiB and a workspace payload to 40 MiB.
- The app is a coursework/demo implementation, not a production-hardened service. Review the limitations in UPGRADE.md before public deployment.
