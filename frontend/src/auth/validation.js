export function newPasswordError(password) {
  if (!password.trim() || password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return "Password must be at least 8 characters and at most 72 bytes.";
  }
  return "";
}
