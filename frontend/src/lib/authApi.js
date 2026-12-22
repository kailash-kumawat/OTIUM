const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

export async function requestAuth(path, payload) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("OTIUM could not be reached. Please try again in a moment.");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || "We couldn’t complete that request. Please try again.",
    );
  }

  return result;
}

export const register = (payload) => requestAuth("/users/register", payload);
export const login = (payload) => requestAuth("/users/login", payload);
export const requestPasswordReset = (email) =>
  requestAuth("/users/reset", { email });
