// Demo JWT-shaped sessions are deliberately unsigned. Real auth belongs on a server.
const TOKEN = "mannai360:session";
const PASSWORD = "mannai360:password";
const email = import.meta.env?.VITE_ADMIN_EMAIL || "admin@mannai360.com";
const initialPassword = import.meta.env?.VITE_ADMIN_PASSWORD || "admin123";
const encode = (value) =>
  btoa(JSON.stringify(value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
export function login(user, password) {
  if (
    user !== email ||
    password !== (localStorage.getItem(PASSWORD) || initialPassword)
  )
    throw new Error("Email or password is incorrect.");
  const header = encode({ alg: "none", typ: "JWT" });
  const payload = encode({
    sub: email,
    exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60,
  });
  localStorage.setItem(TOKEN, header + "." + payload + ".");
}
export function authenticated() {
  try {
    const payload = localStorage
      .getItem(TOKEN)
      .split(".")[1]
      .replaceAll("-", "+")
      .replaceAll("_", "/");
    const session = JSON.parse(atob(payload));
    return session.sub === email && session.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}
export function logout() {
  localStorage.removeItem(TOKEN);
}
export function changePassword(current, next) {
  if (current !== (localStorage.getItem(PASSWORD) || initialPassword))
    throw new Error("Current password is incorrect.");
  if (next.length < 8) throw new Error("Use at least 8 characters.");
  localStorage.setItem(PASSWORD, next);
  logout();
}
