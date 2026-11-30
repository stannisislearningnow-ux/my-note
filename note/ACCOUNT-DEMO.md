# Account setup and demo testing

The current app uses the Laravel API and MySQL database. Accounts are not temporary in-memory demo users.

## Create test accounts

1. Start Laravel and the React frontend using BACKEND-SETUP.md.
2. Open http://localhost:5173.
3. Select Create account.
4. Enter a display name, email, password and matching confirmation.
5. Register a second account with a different email when testing sharing and account isolation.

The backend requires a name, valid email, password of at least 6 characters and password confirmation. The email must not already exist in the users table.

Do not publish shared demo credentials. Use dedicated test accounts, not personal email or passwords.

## Email verification

Registration creates the account and attempts to send a verification email. With the local setting MAIL_MAILER=log, the message is written to:

~~~text
C:\xampp\htdocs\back-end\storage\logs\laravel.log
~~~

Open the generated verification link in the same browser origin used for the frontend. Links expire after 30 minutes and are single-use. A new verification request replaces the previous code.

The app displays a verification reminder while the account is unverified. The current API does not apply a verified-email middleware to every workspace action; do not describe the account as blocked from all use until verification.

For real email delivery, configure SMTP in the Laravel .env. Never commit SMTP credentials or logs.

## Account menu and settings

When signed in, open the account control in the sidebar to access account actions and settings. Profile updates are sent to Laravel. The account preferences endpoint stores font size and default note color. The light/dark theme is part of the workspace data.

## Suggested test sequence

- Register Account A and verify it.
- Log out and log in again.
- Change the account name or avatar.
- Change font size and default note color.
- Change the password; confirm the old session token is revoked and sign in again.
- Request a password reset; use the link in the Laravel log for local testing.
- Register Account B and test sharing from Account A.
- Confirm Account B cannot load Account A's private workspace directly.

There are no pre-created demo credentials in the repository.
