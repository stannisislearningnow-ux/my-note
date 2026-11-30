import EmailAction from "./components/EmailAction";
import useAccount from "./hooks/useAccount";
import AuthPage from "./components/AuthPage";
import WorkspaceGate from "./WorkspaceGate";

// The front door of the website.
//   checking session -> splash screen
//   no account / not signed in -> log in / register page (nothing else is usable)
//   signed in -> the notes app
// <App /> is only mounted while signed in, so logging out unmounts it and
// clears every note held in memory. The next person starts with a clean app.
function AuthGate() {
  const account = useAccount();

  const params=new URLSearchParams(location.search);
  if (["verify","reset"].includes(params.get("action")) && params.get("token")) return <EmailAction action={params.get("action")} token={params.get("token")}/>;
  if (account.isLoading) {
    return (
      <div className={`auth-page ${account.theme === "dark" ? "theme-dark" : ""}`}>
        <p className="auth-splash">Checking your session…</p>
      </div>
    );
  }

  if (!account.user) {
    return (
      <AuthPage theme={account.theme} onLogin={account.login} onRegister={account.register} />
    );
  }

  return <WorkspaceGate key={account.user.id} account={account} />;
}

export default AuthGate;
