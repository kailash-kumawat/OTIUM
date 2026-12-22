import { api } from "./api.js";

export const register = (payload) => api.post("/users/register", payload);
export const login = (payload) => api.post("/users/login", payload);
export const logout = () => api.post("/users/logout");
export const requestPasswordReset = (email) => api.post("/users/reset", { email });
export const resetPassword = ({ token, email, newPassword }) =>
  api.put("/users/reset-password", { token, email, newPassword });
export const refreshSession = () => api.post("/users/refresh-token");
