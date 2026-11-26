const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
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

export const localAuthProvider = {
  async register({ name, email, password }) {
    const data = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password })
    });
    return saveSession(data);
  },

  async login({ email, password }) {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    return saveSession(data);
  },

  async getCurrentUser() {
    if (!localStorage.getItem(TOKEN_KEY)) return null;
    try {
      const data = await request("/auth/me");
      return data.user;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
  },

  async logout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      localStorage.removeItem(TOKEN_KEY);
    }
  }
};
