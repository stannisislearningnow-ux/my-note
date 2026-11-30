// Future production backend adapter.
// Keep the same methods as localAuthProvider and connect them to your real API later.
const API_URL = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "note-app-auth-token";

export async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, {
    signal: AbortSignal.timeout(15000),
    ...options,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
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
  localStorage.setItem("note-cached-user",JSON.stringify(data.user));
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
    try { const user=(await request("/auth/me")).user; localStorage.setItem("note-cached-user",JSON.stringify(user)); return user; }
    catch(e) { if(e.status===401 || e.status===403){localStorage.removeItem(TOKEN_KEY);localStorage.removeItem("note-cached-user");return null;} return JSON.parse(localStorage.getItem("note-cached-user")||"null"); }
  },
  async updateProfile(details) {
    return (await request("/auth/profile", { method: "PATCH", body: JSON.stringify(details) })).user;
  },
  async logout() {
    try { await request("/auth/logout", { method: "POST" }); }
    finally { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem("note-cached-user"); }
  }
};
