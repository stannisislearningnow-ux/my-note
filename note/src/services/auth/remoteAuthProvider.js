// Future production backend adapter.
// Keep the same methods as localAuthProvider and connect them to your real API later.
const API_URL = import.meta.env.VITE_API_URL || "https://your-real-backend.example.com/api";
const TOKEN_KEY = "note-app-auth-token";

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function saveSession(data) {
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export const remoteAuthProvider = {
  async register(details) {
    return saveSession(await request("/auth/register", { method: "POST", body: JSON.stringify(details) }));
  },
  async login(details) {
    return saveSession(await request("/auth/login", { method: "POST", body: JSON.stringify(details) }));
  },
  async getCurrentUser() {
    if (!localStorage.getItem(TOKEN_KEY)) return null;
    try { return (await request("/auth/me")).user; }
    catch { localStorage.removeItem(TOKEN_KEY); return null; }
  },
  async logout() {
    try { await request("/auth/logout", { method: "POST" }); }
    finally { localStorage.removeItem(TOKEN_KEY); }
  }
};
