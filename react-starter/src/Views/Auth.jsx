import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Auth = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(e.target);
    const username = String(form.get("username") || "");
    const password = String(form.get("password") || "");
    try {
      if (mode === "login") {
        await login({ username, password });
        navigate("/nearby");
      } else {
        await register({
          username,
          displayName: String(form.get("displayName") || username),
          email: String(form.get("email") || "") || undefined,
          password,
        });
        navigate("/onboarding");
      }
    } catch {
      setError(mode === "login" ? "Invalid username or password." : "Couldn't create account. Username may be taken.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="view auth">
      <h1>{mode === "login" ? "Log in" : "Create account"}</h1>
      <p className="lede">Simple username + password. Demo only. No email verification.</p>

      <form onSubmit={submit} noValidate>
        {mode === "register" && (
          <>
            <label htmlFor="displayName">Display name<input id="displayName" name="displayName" required minLength={1} /></label>
            <label htmlFor="email">Email (optional, private)<input id="email" name="email" type="email" /></label>
          </>
        )}
        <label htmlFor="username">Username<input id="username" name="username" required minLength={3} maxLength={40} autoComplete="username" /></label>
        <label htmlFor="password">Password<input id="password" name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>

        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? "…" : mode === "login" ? "Log in" : "Create account"}</button>
      </form>

      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Create account" : "Log in"}
      </button>
    </section>
  );
};

export default Auth;
