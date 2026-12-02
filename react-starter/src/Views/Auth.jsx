import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function formatDetail(detail) {
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (typeof d === "string" ? d : d?.msg || d?.detail || JSON.stringify(d)))
      .join(" ");
  }
  if (typeof detail === "string") return detail;
  return "";
}

const Auth = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const form = new FormData(e.target);
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const displayName = String(form.get("displayName") || "").trim();
    const email = String(form.get("email") || "").trim();

    // Client-side checks mirror backend; don't collapse everything to "username taken".
    if (mode !== "login") {
      if (username.length < 3) {
        setError("Username must be at least 3 characters.");
        return;
      }
      if (username.length > 40) {
        setError("Username must be at most 40 characters.");
        return;
      }
      if (!displayName) {
        setError("Display name is required.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
    }

    setSaving(true);
    try {
      if (mode === "login") {
        await login({ username, password });
        navigate("/nearby");
      } else {
        await register({
          username,
          displayName: displayName || username,
          email: email || undefined,
          password,
        });
        navigate("/onboarding");
      }
    } catch (err) {
      const status = err?.response?.status;
      const detail = formatDetail(err?.response?.data?.detail);

      if (mode === "login") {
        setError("Invalid username or password.");
      } else if (status === 409) {
        setError(detail || "Username already taken.");
      } else if (status === 422) {
        setError(detail || "Please check username, password, display name, and email.");
      } else if (status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else {
        // Network error, 500, CORS, wrong /api base, etc. — don't claim username is taken.
        setError(
          detail
            ? `Couldn't create account: ${detail}`
            : "Couldn't create account. Please check your connection or try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="view auth">
      <h1>{mode === "login" ? "Log in" : "Create account"}</h1>
      <p className="lede">Simple username + password. Demo only. No email verification.</p>

      <form onSubmit={submit}>
        {mode === "register" && (
          <>
            <label htmlFor="displayName">
              Display name
              <input id="displayName" name="displayName" required minLength={1} maxLength={80} />
            </label>
            <label htmlFor="email">
              Email (optional, private)
              <input id="email" name="email" type="email" />
            </label>
          </>
        )}
        <label htmlFor="username">
          Username
          <input id="username" name="username" required minLength={3} maxLength={40} autoComplete="username" />
        </label>
        <label htmlFor="password">
          Password
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "login" ? undefined : 8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving}>
          {saving ? "…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
        {mode === "login" ? "Create account" : "Log in"}
      </button>
    </section>
  );
};

export default Auth;
