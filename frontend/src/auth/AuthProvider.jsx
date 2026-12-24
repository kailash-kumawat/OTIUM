import { useCallback, useEffect, useState } from "react";
import { endSession, login, restoreSession } from "../services/authService";
import { AuthContext } from "./AuthContext";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [sessionError, setSessionError] = useState("");

  const initialize = useCallback(async () => {
    setInitializing(true);
    setSessionError("");
    try {
      setUser(await restoreSession());
    } catch (error) {
      setUser(null);
      setSessionError(error.message);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((restoredUser) => { if (active) setUser(restoredUser); })
      .catch((error) => { if (active) setSessionError(error.message); })
      .finally(() => { if (active) setInitializing(false); });
    return () => { active = false; };
  }, []);

  const signIn = async (credentials) => {
    const response = await login(credentials);
    setUser(response.data);
    setSessionError("");
  };

  const signOut = async () => {
    await endSession();
    setUser(null);
    setSessionError("");
  };

  const invalidate = () => {
    setUser(null);
    setSessionError("");
  };

  return (
    <AuthContext.Provider value={{ user, initializing, sessionError, initialize, signIn, signOut, invalidate }}>
      {children}
    </AuthContext.Provider>
  );
}
