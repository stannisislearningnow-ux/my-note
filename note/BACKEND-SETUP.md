# Local account backend

This project now uses a small Express backend for registration and login. It saves accounts in `server/data/users.json`; passwords are stored as bcrypt hashes, not plain text.

## Start the project

1. Run `npm install` once.
2. Run `npm run dev:all` to start the backend and Vite frontend together.
3. Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

You can also start them separately with `npm run server` and `npm run dev`. The backend runs at `http://localhost:4000`.

## Behaviour

- Registering a new email creates a user and saves it to `server/data/users.json`.
- Email comparison ignores uppercase/lowercase differences.
- Registering an existing email returns an error: `This email already exists. Please log in instead.`
- Login checks the saved email and password.
- The login token is stored in browser local storage so a refresh keeps the user logged in while the local backend is running.
- User accounts remain in the JSON file after restarting the backend. Demo login sessions are held in memory, so after restarting the backend the user may need to log in again.

## Replacing this with a real backend later

The React app calls a small provider interface in `src/services/auth/`. Both providers expose `register`, `login`, `getCurrentUser`, and `logout`.

For now, `.env.example` selects `VITE_AUTH_PROVIDER=local`. When your real backend is ready, set `VITE_AUTH_PROVIDER=remote` and set `VITE_API_URL` to its API base URL. Update only `src/services/auth/remoteAuthProvider.js` if your real backend uses different endpoint paths or response fields. The UI and `useAccount` hook can stay the same.

The local JSON backend is for development/demo use only. It is not suitable for deployment or real user accounts. A production backend should use a proper database, HTTPS, secure session/cookie handling, rate limiting, email verification, and password reset flows.
