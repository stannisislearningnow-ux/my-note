import { useEffect, useState } from "react";
import authService from "../services/auth";

function useAccount() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("light");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    authService.getCurrentUser()
      .then(currentUser => { if (isMounted) setUser(currentUser); })
      .finally(() => { if (isMounted) setIsLoading(false); });
    return () => { isMounted = false; };
  }, []);

  async function register(details) {
    const registeredUser = await authService.register(details);
    setUser(registeredUser);
    return registeredUser;
  }

  async function login(details) {
    const loggedInUser = await authService.login(details);
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function logout() {
    await authService.logout();
    setUser(null);
  }

  function toggleTheme() {
    setTheme(current => current === "light" ? "dark" : "light");
  }

  return { user, theme, isLoading, register, login, logout, toggleTheme };
}

export default useAccount;
