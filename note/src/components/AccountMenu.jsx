import SettingsPanel from "./SettingsPanel";
import { useState } from "react";

function AccountMenu({ user, theme, onLogin, onRegister, onLogout, onToggleTheme, onUpdateProfile, account, onPasswordChanged, onClose }) {
  const [view, setView] = useState("menu");
  const [authMode, setAuthMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [avatar, setAvatar] = useState(null);
  const [reading, setReading] = useState(false);
  function openProfile() { setName(user.name); setAvatar(user.avatar || null); setError(""); setView("profile"); }
  async function chooseAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) { setError("Choose a PNG, JPEG or WebP image under 2 MB."); return; }
    setReading(true); setError("");
    try {
      const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      const img = new Image(); img.src = url; await img.decode(); setAvatar(url);
    } catch { setError("Could not read this image."); } finally { setReading(false); }
  }
  async function submitProfile(event) {
    event.preventDefault(); setError(""); setIsSubmitting(true);
    try { await onUpdateProfile({ name: name.trim(), avatar }); setView("settings"); }
    catch (e) { setError(e.message); } finally { setIsSubmitting(false); }
  }

  function openAuth(mode) {
    setAuthMode(mode);
    setView("auth");
    setError("");
  }

  async function submitAuth(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    if (authMode === "register" && !name.trim()) {
      setError("Please enter a display name.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (authMode === "register") {
        await onRegister({ name: name.trim(), email: email.trim(), password });
      } else {
        await onLogin({ email: email.trim(), password });
      }
      setView("menu");
      setPassword("");
      setName("");
    } catch (authError) {
      setError(authError.message || "Authentication failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLogout() {
    onLogout();
    setView("menu");
    onClose();
  }

  return (
    <section className="account-popover" aria-label="Account menu">
      {view === "auth" && (
        <>
          <div className="account-popover-heading">
            <button className="account-back" onClick={() => setView("menu")} aria-label="Back">←</button>
            <div>
              <h3>{authMode === "login" ? "Welcome back" : "Create an account"}</h3>
              <p>{authMode === "login" ? "Log in to your account" : "Your account will be saved locally"}</p>
            </div>
          </div>
          <form className="account-auth-form" onSubmit={submitAuth}>
            {authMode === "register" && (
              <label>Display name
                <input value={name} onChange={event => setName(event.target.value)} placeholder="Your name" />
              </label>
            )}
            <label>Email
              <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
            </label>
            <label>Password
              <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 6 characters" />
            </label>
            {error && <p className="account-error">{error}</p>}
            <button className="account-primary-button" type="submit" disabled={isSubmitting}>{isSubmitting ? "Please wait..." : authMode === "login" ? "Log in" : "Register"}</button>
          </form>
          <p className="account-switch-auth">
            {authMode === "login" ? "New here?" : "Already have an account?"}{" "}
            <button onClick={() => openAuth(authMode === "login" ? "register" : "login")}>
              {authMode === "login" ? "Register" : "Log in"}
            </button>
          </p>
        </>
      )}

      {["security","preferences"].includes(view) && <SettingsPanel view={view} account={account} onBack={()=>setView("settings")} onPasswordChanged={onPasswordChanged}/>}
      {view === "profile" && user && <form className="account-auth-form" onSubmit={submitProfile}>
        <h3>Edit profile</h3>
        <div className="account-avatar account-avatar-large">{avatar ? <img src={avatar} alt="Avatar preview" /> : name.charAt(0).toUpperCase()}</div>
        <label>Display name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Avatar (PNG, JPEG, WebP · max 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseAvatar} disabled={reading || isSubmitting}/></label>
        <button type="button" onClick={() => setAvatar(null)} disabled={reading || isSubmitting}>Remove avatar</button>
        {error && <p className="account-error">{error}</p>}
        <button className="account-primary-button" disabled={reading || isSubmitting || !name.trim()}>Save profile</button>
        <button type="button" disabled={reading || isSubmitting} onClick={() => setView("settings")}>Cancel</button>
      </form>}
      {view === "settings" && user && (
        <>
          <div className="account-popover-heading">
            <button className="account-back" onClick={() => setView("menu")} aria-label="Back">←</button>
            <div><h3>Account settings</h3><p>Manage your account</p></div>
          </div>
          <div className="account-settings-content">
            <div className="account-settings-section">
              <span className="account-section-label">PROFILE</span><button className="account-secondary-button" onClick={openProfile}>Edit profile</button>
              <div className="account-setting-row">
                <span>Display name</span><strong>{user.name}</strong>
              </div>
              <div className="account-setting-row">
                <span>Email address</span><strong>{user.email}</strong>
              </div>
            </div>
            <div className="account-settings-section">
              <span className="account-section-label">APPEARANCE</span>
              <button className="account-setting-action" onClick={onToggleTheme}>
                <span><strong>Dark mode</strong><small>Change the app's appearance</small></span>
                <span className={`account-switch ${theme === "dark" ? "enabled" : ""}`}><i /></span>
              </button>
            </div>
            <div className="account-settings-section">
              <span className="account-section-label">MORE SETTINGS</span>
              <button className="account-setting-action" onClick={()=>setView("security")}>🔒 Privacy & security</button>
              <button className="account-setting-action" onClick={()=>setView("preferences")}>⚙️ Preferences</button>
            </div>
          </div>
          <button className="account-logout-button" onClick={handleLogout}>↪ Log out</button>
        </>
      )}

      {view === "menu" && !user && (
        <>
          <div className="account-popover-heading">
            <div className="account-avatar account-avatar-large">?</div>
            <div><h3>Welcome to My Notes</h3><p>Sign in to access your account</p></div>
          </div>
          <div className="account-guest-actions">
            <button className="account-primary-button" onClick={() => openAuth("login")}>Log in</button>
            <button className="account-secondary-button" onClick={() => openAuth("register")}>Create an account</button>
          </div>
          <p className="account-demo-note">Local development account · Saved on this computer</p>
        </>
      )}

      {view === "menu" && user && (
        <>
          <div className="account-popover-heading">
            <div className="account-avatar account-avatar-large">{user.avatar ? <img src={user.avatar} alt="Profile" /> : user.name.charAt(0).toUpperCase()}</div>
            <div className="account-user-details"><h3>{user.name}</h3><p>{user.email}</p></div>
          </div>
          <div className="account-menu-items">
            <button onClick={onToggleTheme}><span>◐</span> {theme === "dark" ? "Light mode" : "Dark mode"}<span className="account-menu-trailing">{theme === "dark" ? "On" : "Off"}</span></button>
            <button onClick={() => setView("settings")}><span>⚙</span> Account settings <span className="account-menu-trailing">›</span></button>
          </div>
          <button className="account-logout-button" onClick={handleLogout}>↪ Log out</button>
        </>
      )}
    </section>
  );
}

export default AccountMenu;
