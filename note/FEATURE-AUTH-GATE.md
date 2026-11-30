# Login gate and account authentication

The frontend shows the notes workspace only after the visitor has signed in through the Laravel API.

## Visitor flow

1. **No active session:** the app shows the login/create-account page.
2. **Create account:** the visitor enters a name, email, password and password confirmation. The backend validates the input and stores the account in MySQL.
3. **Login:** the frontend sends the email and password to Laravel.
4. **Signed in:** the account is loaded through /api/auth/me and the user's workspace is loaded from /api/workspace.
5. **Logout:** the current bearer token is revoked by Laravel and removed from browser local storage.

## Implementation

- src/AuthGate.jsx decides whether to show the session-check screen, authentication form or notes workspace.
- src/components/AuthPage.jsx contains the login, registration and forgot-password forms.
- src/hooks/useAccount.js manages the signed-in account and account actions.
- src/services/auth/remoteAuthProvider.js sends bearer-token requests to the Laravel API.
- src/WorkspaceGate.jsx loads the local IndexedDB workspace and/or remote workspace after sign-in.
- Laravel routes are defined in laravel-backend/routes/api.php.

## API endpoints used

- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me
- PATCH /api/auth/profile
- POST /api/auth/logout
- POST /api/auth/forgot
- POST /api/auth/verify
- POST /api/auth/resend
- POST /api/auth/reset
- POST /api/auth/password
- PATCH /api/auth/preferences

Registration requires password_confirmation. Passwords are hashed by Laravel before being stored. The backend stores a hash of each bearer token in MySQL; the raw token is returned to the browser and kept in local storage.

## Email verification

The application sends a verification message after registration. In a local environment using MAIL_MAILER=log, retrieve the link from storage/logs/laravel.log. The UI shows a reminder to unverified users. The current API does not require verified status for every authenticated workspace request.

## Security and limitations

- The login gate is a frontend experience; authorization of API data is performed by bearer-token checks on the backend.
- The browser stores the bearer token in local storage. Use HTTPS in any public deployment.
- Offline use requires a previously authenticated account and cached workspace. New login, registration, verification and account actions require an internet connection.
- Do not use personal credentials for classroom demonstrations. Use separate test accounts.
