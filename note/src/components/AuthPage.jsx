import {request} from "../services/auth/remoteAuthProvider";
import { useState } from "react";

const MIN_PASSWORD_LENGTH = 6; // same rule as the backend

// Full-page log in / register screen. Shown instead of the app until the
// visitor has an account and is signed in.
function AuthPage({ theme = "light", onLogin, onRegister }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === "register";
  const [notice,setNotice]=useState("");
  const [forgot,setForgot]=useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirm("");
  }

  // Returns an error message, or "" when the form is fine.
  function validate() {
    if (isRegister && !name.trim()) return "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Please enter a valid email address.";
    if (!password) return "Please enter your password.";
    if (isRegister && password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (isRegister && password !== confirm) return "The two passwords don't match.";
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      if (isRegister) {
        await onRegister({ name: name.trim(), email: email.trim(), password, password_confirmation: confirm });
      } else {
        await onLogin({ email: email.trim(), password });
      }
      // Success: the gate swaps this page for the app, so nothing else to do.
    } catch (authError) {
      setError(
        authError.status
          ? authError.message
          : "Can't reach the server. Make sure the backend is running (php artisan serve)."
      );
      setIsSubmitting(false);
    }
  }

  if(forgot) return <div className="auth-page"><form className="auth-card" onSubmit={async e=>{e.preventDefault();setError("");try{await request("/auth/forgot",{method:"POST",body:JSON.stringify({email})});setNotice("If the account exists, a reset link will be sent.");}catch(e){setError(e.message)}}}><h1>Reset password</h1><label className="auth-field">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><p role="status">{notice}</p><p role="alert">{error}</p><button className="auth-submit">Send reset link</button><button type="button" onClick={()=>{setForgot(false);setError("")}}>Back to login</button></form></div>;
  return (
    <div className={`auth-page ${theme === "dark" ? "theme-dark" : ""}`}>
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>📝 My Notes</h1>
        <p className="auth-intro">
          {isRegister
            ? "Create an account to start taking notes."
            : "Log in to your account to use your notes."}
        </p>

        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? "active" : ""}`} onClick={() => switchMode("login")}>
            Log in
          </button>
          <button type="button" role="tab" aria-selected={isRegister}
            className={`auth-tab ${isRegister ? "active" : ""}`} onClick={() => switchMode("register")}>
            Create account
          </button>
        </div>

        {isRegister && (
          <label className="auth-field">
            Name
            <input type="text" autoComplete="name" value={name}
              onChange={event => { setName(event.target.value); setError(""); }} />
          </label>
        )}

        <label className="auth-field">
          Email
          <input type="email" autoComplete="email" value={email}
            onChange={event => { setEmail(event.target.value); setError(""); }} />
        </label>

        <label className="auth-field">
          Password
          <input type="password" autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={event => { setPassword(event.target.value); setError(""); }} />
        </label>

        {isRegister && (
          <label className="auth-field">
            Confirm password
            <input type="password" autoComplete="new-password" value={confirm}
              onChange={event => { setConfirm(event.target.value); setError(""); }} />
          </label>
        )}

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? "Please wait…" : isRegister ? "Create account" : "Log in"}
        </button>

        {!isRegister && <button type="button" className="auth-link" onClick={()=>{setForgot(true);setError("")}}>Forgot password?</button>}
        <p className="auth-switch">
          {isRegister ? "Already have an account? " : "New here? "}
          <button type="button" className="auth-link"
            onClick={() => switchMode(isRegister ? "login" : "register")}>
            {isRegister ? "Log in" : "Create an account"}
          </button>
        </p>
      </form>
    </div>
  );
}

export default AuthPage;
