import { request, setCsrfToken } from "./api";
let user = null;
function update(result) {
  user = result.user || null;
  setCsrfToken(result.csrfToken || null);
  window.dispatchEvent(new Event("mannai360:auth-change"));
  return user;
}
export const currentUser = () => user;
export const authenticated = () => !!user;
export async function initAuth() {
  return update(await request("/auth/me"));
}
export async function login(email, password) {
  return update(
    await request("/auth/login", { method: "POST", body: { email, password } }),
  );
}
export async function logout() {
  await request("/auth/logout", { method: "POST", body: {} });
  update({});
}
export async function changePassword(current, next) {
  await request("/auth/password", { method: "POST", body: { current, next } });
  update({});
}
export async function resetUserPassword(id, password) {
  await request("/auth/users/" + encodeURIComponent(id) + "/password", {
    method: "POST",
    body: { password },
  });
}
export function clearSession() {
  update({});
}
