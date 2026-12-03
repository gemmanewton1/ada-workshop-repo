import api, { setToken } from "./api";

export async function register(payload) {
  const res = await api.post("/auth/register", payload);
  setToken(res.data.token);
  return res.data;
}

export async function login(payload) {
  const res = await api.post("/auth/login", payload);
  setToken(res.data.token);
  return res.data;
}

export async function logout() {
  try {
    await api.post("/auth/logout");
  } catch {
    /* ignore */
  }
  setToken(null);
}

export async function fetchMe() {
  const res = await api.get("/auth/me");
  return res.data;
}
