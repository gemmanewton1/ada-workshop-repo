import axios from "axios";

// In production the frontend and API share an origin, so /api is proxied by
// Vercel. Locally, create-react-app's "proxy" setting forwards /api to :8080.
// Set REACT_APP_API_URL only when pointing at a separate backend deployment.
// The app calls routes like /auth/register, so baseURL must end in /api.
const rawBase = (process.env.REACT_APP_API_URL || "/api").trim().replace(/\/+$/, "");
const baseURL = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;

const TOKEN_KEY = "nearby.token";

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore storage errors */
  }
}

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
