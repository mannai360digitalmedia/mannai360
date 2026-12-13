let csrfToken = null;
export function setCsrfToken(value) {
  csrfToken = value;
}
export async function request(
  path,
  { method = "GET", body, headers = {}, signal } = {},
) {
  const isForm = body instanceof FormData;
  const response = await fetch("/api" + path, {
    method,
    credentials: "same-origin",
    signal,
    headers: {
      ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
      ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      ...headers,
    },
    ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw Error(
      "The API is unavailable. Start the backend server or check your hosting configuration.",
    );
  }
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/login")
      window.dispatchEvent(new Event("mannai360:session-expired"));
    const error = Error(data.error || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
export async function upload(file, scope = "cms") {
  if (file.size > 2 * 1024 * 1024)
    throw Error("Use an image smaller than 2 MB.");
  const body = new FormData();
  body.append("scope", scope);
  body.append("file", file);
  const result = await request("/uploads", { method: "POST", body });
  return result.url;
}
