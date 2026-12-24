import { api } from "./api.js";

export const register = (payload) => api.post("/users/register", payload);
export const login = (payload) => api.post("/users/login", payload);
export const logout = () => api.post("/users/logout");
export const requestPasswordReset = (email) =>
  api.post("/users/reset", { email });
export const resetPassword = ({ token, email, newPassword }) =>
  api.put("/users/reset-password", { token, email, newPassword });
export const refreshSession = () => api.post("/users/refresh-token");
export const getCurrentUser = () => api.get("/users/profile");

let refreshInFlight;
let restorationInFlight;

export function refreshSessionOnce() {
  if (!refreshInFlight) {
    refreshInFlight = refreshSession().finally(() => {
      refreshInFlight = undefined;
    });
  }
  return refreshInFlight;
}

export function restoreSession() {
  if (!restorationInFlight) {
    restorationInFlight = (async () => {
      try {
        return (await getCurrentUser()).data;
      } catch (error) {
        if (error.status !== 401) throw error;
      }
      try {
        await refreshSessionOnce();
        return (await getCurrentUser()).data;
      } catch (error) {
        if (error.status === 401) return null;
        throw error;
      }
    })().finally(() => {
      restorationInFlight = undefined;
    });
  }
  return restorationInFlight;
}

export async function endSession() {
  try {
    await logout();
  } catch (error) {
    if (error.status !== 401) throw error;
    try {
      await refreshSessionOnce();
      await logout();
    } catch (retryError) {
      if (retryError.status !== 401) throw retryError;
      // The session is already invalid.
    }
  }
}
