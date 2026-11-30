# Upgrade an existing My Notes installation

This guide applies when the Laravel project is already located at C:\xampp\htdocs\back-end and contains a working .env and MySQL database.

## Before changing files

1. Export the MySQL note_app database from phpMyAdmin.
2. Back up the whole C:\xampp\htdocs\back-end folder.
3. Back up the frontend project folder.
4. Stop the Laravel and Vite terminals.
5. Do not delete the existing .env, APP_KEY, database or vendor folder.

## Update the Laravel backend

The current backend source in the repository is note/laravel-backend. Copy these updated files into the existing htdocs project:

~~~powershell
Copy-Item "C:\Users\Hello\Downloads\MyNote\note\laravel-backend\routes\api.php" "C:\xampp\htdocs\back-end\routes\api.php" -Force

Copy-Item "C:\Users\Hello\Downloads\MyNote\note\laravel-backend\config\note.php" "C:\xampp\htdocs\back-end\config\note.php" -Force

Copy-Item "C:\Users\Hello\Downloads\MyNote\note\laravel-backend\database\migrations\2026_11_30_000003_sync_sharing.php" "C:\xampp\htdocs\back-end\database\migrations\2026_11_30_000003_sync_sharing.php" -Force
~~~

The existing backend must already contain the earlier Notes migrations:

- 2026_11_28_000001_create_note_storage.php
- 2026_11_28_000002_account_settings.php

Also confirm bootstrap/app.php registers routes/api.php in its withRouting(...) configuration. Keep the other routing arguments.

If you are setting up from the tracked Laravel source rather than upgrading an existing installation, copy the full note/laravel-backend folder to C:\xampp\htdocs\back-end as described in BACKEND-SETUP.md.

## Run the database migration

Open PowerShell in the htdocs backend:

~~~powershell
cd C:\xampp\htdocs\back-end
php artisan config:clear
php artisan migrate
php artisan route:list --path=api
~~~

The new 2026_11_30_000003_sync_sharing migration adds a workspace revision column and the note_shares table. Existing user/workspace rows are retained when this migration runs normally.

**Do not run php artisan migrate:fresh.** It drops the existing tables and their data.

Keep the current .env and database credentials. If the frontend URL changed, update NOTE_FRONTEND_URL and run php artisan config:clear.

## Update the frontend

Pull or copy the latest frontend source into the repository's note folder. Preserve the local frontend .env and confirm it contains:

~~~ini
VITE_API_URL=/api
~~~

Then run:

~~~powershell
cd C:\Users\Hello\Downloads\MyNote\note
npm ci
npm run lint
npm run build
npm run preview -- --port 5173 --strictPort
~~~

The production build generates sw.js. The preview and development servers proxy /api to Laravel at http://127.0.0.1:8000. Keep both backend and frontend processes running.

## Verify after upgrade

1. Confirm http://127.0.0.1:8000/up responds.
2. Confirm php artisan route:list --path=api lists the authentication, workspace and sharing endpoints.
3. Sign in with an existing account.
4. Confirm existing notes and folders remain.
5. Create and edit a note; wait for Saved and reload.
6. Create a second test account and check account isolation.
7. Share an unlocked note with the second account; test read-only, edit and revoke.
8. Install/refresh the service worker online, then test offline reload and resynchronization.

Old Express demo accounts and any notes kept only in the old server/data/users.json or browser-only state are not automatically imported into the Laravel MySQL database. Export or migrate any data you need before removing the old files.
