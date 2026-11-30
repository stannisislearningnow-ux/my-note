# My Notes

My Notes is a note-management application with a React + Vite frontend and a Laravel 12 API backed by MySQL/MariaDB.

The project lives in the **note/** directory. The Laravel source is kept in the repository at **note/laravel-backend/**. For the Windows/XAMPP workflow used by this team, copy that backend folder to **C:\xampp\htdocs\back-end** and run it there with Laravel's Artisan development server.

## Start here

- [Project overview and quick start](note/README.md)
- [Laravel + XAMPP backend setup](note/BACKEND-SETUP.md)
- [Updating an existing backend](note/UPGRADE.md)

## Architecture

- **Frontend:** React, Vite and a generated service worker.
- **Backend:** Laravel 12 REST API.
- **Database:** MySQL/MariaDB managed locally through XAMPP.
- **Offline workspace:** IndexedDB in the browser; pending changes sync to Laravel when a connection is available.
- **Local API address:** Laravel runs at http://127.0.0.1:8000 and Vite proxies /api requests to it.
- **Local frontend address:** http://localhost:5173.

The frontend and Laravel backend are started in separate terminals. The old Express/JSON-file server is no longer used.

## Important

Putting the Laravel folder inside XAMPP's htdocs directory is the chosen file location. In the documented local workflow, the API is started with **php artisan serve --host=127.0.0.1 --port=8000**; it is not opened as http://localhost/back-end. Apache may be started for phpMyAdmin, while Artisan serves the Laravel API.

Do not commit local .env files, vendor/, node_modules/, SQLite files, database exports, or credentials. See the backend setup guide for the complete procedure.
