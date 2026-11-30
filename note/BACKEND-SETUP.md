# Laravel backend setup (Windows + XAMPP)

This project uses **Laravel 12**, not Express. The frontend is in the Git checkout; the runnable Laravel backend is copied to **C:\xampp\htdocs\back-end** and started with Artisan.

Use this guide for a fresh local setup. If the backend is already installed and contains user data, follow the preservation notes and do not recreate or reset the database.

## 1. Requirements

Install or enable:

- XAMPP with MySQL/MariaDB and phpMyAdmin.
- PHP 8.3 or newer is recommended for the currently committed Composer lock file.
- Composer.
- Node.js 22 LTS and npm.
- PHP extensions: pdo_mysql, intl, mbstring, openssl and fileinfo.

In PowerShell, check the active CLI versions:

~~~powershell
php -v
where.exe php
php -m
composer --version
node --version
npm --version
~~~

Make sure the PHP shown by php -v is the XAMPP PHP version you intend to use. If where.exe php lists another PHP installation first, correct your PATH before running Composer or Artisan.

### PHP 8.2 note

The project's composer.json allows PHP 8.2, but the current composer.lock may pin laravel/pint 1.32.3, which requires PHP 8.3. If Composer reports that exact platform conflict on PHP 8.2.12, either switch the CLI to PHP 8.3+ or run this once in the tracked Laravel source folder, then commit the updated composer.lock and copy it to the htdocs backend:

~~~powershell
composer update laravel/pint --with-dependencies
~~~

Do not use --ignore-platform-reqs as a permanent fix.

## 2. Put Laravel under XAMPP htdocs

The repository contains the Laravel project source at:

~~~text
C:\Users\Hello\Downloads\MyNote\note\laravel-backend
~~~

Copy the **contents of that Laravel project folder** to:

~~~text
C:\xampp\htdocs\back-end
~~~

The destination must directly contain artisan and composer.json. Do not put another nested laravel-backend folder between htdocs\back-end and artisan.

If C:\xampp\htdocs\back-end already contains your working Laravel installation, do not overwrite its .env or database. Back it up first, then copy the updated source files from the repository as described in [UPGRADE.md](UPGRADE.md).

If you are extracting the supplied back-end.rar instead, extract it to C:\xampp\htdocs\back-end. The archive is a local setup package and may contain local-only files. Then copy the current routes/api.php, config/note.php and migration 2026_11_30_000003_sync_sharing.php from the repository's note\laravel-backend folder into the matching htdocs folders. The Git repository is the source of truth for the latest application code.

## 3. Create the MySQL database

1. Open XAMPP Control Panel.
2. Start **MySQL**.
3. Start **Apache** if you want to use phpMyAdmin.
4. Open http://localhost/phpmyadmin.
5. Create a database named **note_app** with collation **utf8mb4_general_ci**.

If the application already has a working database, keep it and use its actual database name and credentials instead. Export a backup before applying migrations to an existing database.

## 4. Configure Laravel .env

Open PowerShell in the backend folder:

~~~powershell
cd C:\xampp\htdocs\back-end
~~~

If .env does not exist, create it from the example:

~~~powershell
Copy-Item .env.example .env
~~~

Do not replace an existing .env. Preserve its APP_KEY and existing database credentials.

For a standard local XAMPP MySQL setup, set these values in .env:

~~~ini
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=note_app
DB_USERNAME=root
DB_PASSWORD=

MAIL_MAILER=log
NOTE_FRONTEND_URL=http://localhost:5173
~~~

Use your actual MySQL username, password, port and database name if they differ.

MAIL_MAILER=log is for local testing. Laravel writes verification and password-reset links to storage/logs/laravel.log instead of sending email. Configure SMTP separately when real email delivery is required.

Generate an application key only for a fresh installation whose APP_KEY is empty:

~~~powershell
php artisan key:generate
~~~

Never regenerate the APP_KEY for an existing installation unless you understand the effect on any encrypted application data.

## 5. Install dependencies and migrate

From C:\xampp\htdocs\back-end:

~~~powershell
composer install
php artisan config:clear
php artisan migrate
php artisan route:list --path=api
~~~

The migrations create the Laravel user/support tables and the Notes tables for workspace storage, account preferences/email tokens, workspace revision and sharing.

If route:list does not show the API routes, open bootstrap/app.php and confirm that its existing withRouting(...) call includes:

~~~php
api: __DIR__.'/../routes/api.php',
~~~

Keep the existing web, commands and health route arguments. Do not replace the whole bootstrap/app.php file with a snippet.

**Never run php artisan migrate:fresh on a database that contains accounts or notes.** It drops tables and deletes data.

## 6. Start Laravel

Still in C:\xampp\htdocs\back-end, run:

~~~powershell
php artisan serve --host=127.0.0.1 --port=8000
~~~

Keep this terminal open.

Check the health endpoint:

- http://127.0.0.1:8000/up

Important: the backend folder is stored under htdocs, but this setup serves Laravel with Artisan on port 8000. Do not expect the API to run at http://localhost/back-end. Apache is only needed here for phpMyAdmin; the Vite proxy expects Laravel at 127.0.0.1:8000.

## 7. Configure and start React

Open a **second** terminal. The frontend folder is the note directory in your Git checkout:

~~~powershell
cd C:\Users\Hello\Downloads\MyNote\note
~~~

Create the frontend .env if it does not exist:

~~~powershell
Copy-Item .env.example .env
~~~

Make sure the frontend .env contains:

~~~ini
VITE_API_URL=/api
~~~

Install exactly the versions in package-lock.json:

~~~powershell
npm ci
~~~

Check and build:

~~~powershell
npm run lint
npm run build
~~~

For production-preview and offline/PWA testing:

~~~powershell
npm run preview -- --port 5173 --strictPort
~~~

Open http://localhost:5173. The Vite configuration proxies /api requests to Laravel at http://127.0.0.1:8000, so keep both terminals running.

For normal development with hot reload, use npm run dev instead of preview. Rebuild before testing the generated service worker/offline behavior.

## 8. Daily startup

1. Start MySQL in XAMPP.
2. Terminal 1: run php artisan serve --host=127.0.0.1 --port=8000 from C:\xampp\htdocs\back-end.
3. Terminal 2: run npm run preview -- --port 5173 --strictPort from the repository's note folder. Run npm run build first whenever frontend source changes.
4. Open http://localhost:5173.

## 9. API smoke tests

Use Postman or another API client. The browser frontend does the same requests through the Vite /api proxy.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in |
| GET | /api/auth/me | Get the current account |
| PATCH | /api/auth/profile | Update name/avatar |
| POST | /api/auth/logout | Revoke the current token |
| POST | /api/auth/verify | Verify an email token |
| POST | /api/auth/resend | Resend verification |
| POST | /api/auth/forgot | Request password-reset link |
| POST | /api/auth/reset | Reset password |
| POST | /api/auth/password | Change password |
| PATCH | /api/auth/preferences | Save account preferences |
| GET | /api/workspace | Load workspace and revision |
| PUT | /api/workspace | Save workspace with its revision |
| GET | /api/shares | List incoming/outgoing shares |
| POST | /api/shares | Share an unlocked note |
| PATCH | /api/shares/{id} | Edit a shared note when permission is edit |
| DELETE | /api/shares/{id} | Revoke a share as its owner |

Registration JSON example:

~~~json
{
  "name": "Test User",
  "email": "testuser@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
~~~

For authenticated endpoints, select Bearer Token in Postman and paste the token returned by registration or login. Workspace GET returns a data object and revision number. Workspace PUT must include the revision value it last received; a stale revision returns HTTP 409 so unsynchronized changes are not silently overwritten.

To test sharing, register two separate accounts. Save an unlocked note as Account A, then POST to /api/shares with note_id, Account B's registered email and permission set to read or edit. Sign in as Account B to verify access. Locked notes cannot be shared.

## 10. Email, public demos and security

- Local MAIL_MAILER=log writes links to storage/logs/laravel.log. Do not publish or share that log.
- For actual email, configure SMTP in the Laravel .env and run php artisan config:clear. Never commit SMTP passwords or app passwords.
- For public demo links, set NOTE_FRONTEND_URL to the public HTTPS frontend URL and APP_DEBUG=false. Restart/clear config after changing values.
- The optional Cloudflare Quick Tunnel command is: cloudflared tunnel --protocol http2 --url http://localhost:5173. Keep MySQL and both application terminals running. The generated URL is temporary.
- Never expose MySQL or phpMyAdmin directly to the internet.
- Never commit .env, vendor/, database files, SQL exports, logs, or credentials.

## Troubleshooting

| Symptom | Check |
|---|---|
| Could not open input file: artisan | Change directory to C:\xampp\htdocs\back-end, the folder that directly contains artisan. |
| Could not find driver | Enable pdo_mysql in the active php.ini; confirm with php --ini and php -m. |
| The intl PHP extension is required | Enable extension=intl in the active php.ini if Composer reports it is needed. |
| Unknown database | Create note_app in phpMyAdmin and verify the DB values in .env. |
| API returns 404 | Check routes/api.php, the api entry in bootstrap/app.php and php artisan route:list --path=api. |
| Frontend API request fails | Confirm Laravel is running on port 8000 and frontend VITE_API_URL is /api. |
| Blank frontend page | Check the browser Console, run npm run build, inspect the Vite terminal, then unregister an old service worker if one is serving stale assets. |
| Composer says Pint requires PHP 8.3 | Use PHP 8.3+ or follow the PHP 8.2 lock-file note above. |
