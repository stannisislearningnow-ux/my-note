# Laravel backend source

This folder is the Laravel 12 backend source tracked in the My Notes repository. The team's Windows/XAMPP runtime copy is placed at:

~~~text
C:\xampp\htdocs\back-end
~~~

Copy the contents of this project folder there. The destination should directly contain artisan and composer.json. Keep its .env, vendor/ and database files local; those are not source files to commit.

## Start

From the runtime copy:

~~~powershell
cd C:\xampp\htdocs\back-end
composer install
php artisan config:clear
php artisan migrate
php artisan route:list --path=api
php artisan serve --host=127.0.0.1 --port=8000
~~~

Configure MySQL and NOTE_FRONTEND_URL in the runtime .env before migrating. See [the full backend setup guide](../BACKEND-SETUP.md) for prerequisites, XAMPP, environment configuration, frontend proxy, API smoke tests and troubleshooting.

This application is not served at /back-end by Apache in the documented workflow. Artisan serves the API at http://127.0.0.1:8000, and Vite proxies the frontend's /api requests to that address.
