import { localAuthProvider } from "./localAuthProvider";
import { remoteAuthProvider } from "./remoteAuthProvider";

// Change VITE_AUTH_PROVIDER to "remote" when your real backend is ready.
const authProvider = import.meta.env.VITE_AUTH_PROVIDER === "remote"
  ? remoteAuthProvider
  : localAuthProvider;

export default authProvider;
