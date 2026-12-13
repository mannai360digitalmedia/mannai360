import { request, upload } from "./api";
import { currentUser } from "./auth";
let cache = null;
export async function readData() {
  cache = await request(
    currentUser()?.role === "Admin" ? "/admin/content" : "/content",
  );
  return cache;
}
function publish(value) {
  cache = value;
  window.dispatchEvent(new Event("mannai360:change"));
  return value;
}
async function mutation(body) {
  if (!cache?._revision) await readData();
  try {
    return publish(
      await request("/admin/content", {
        method: "POST",
        body: { ...body, revision: cache._revision },
      }),
    );
  } catch (e) {
    if (e.status === 409) await readData();
    throw e;
  }
}
export async function updateData(mutator) {
  if (!cache) await readData();
  const next = structuredClone(cache);
  mutator(next);
  const changes = {};
  for (const key of ["settings", "home", "about", "copy"])
    if (JSON.stringify(next[key]) !== JSON.stringify(cache[key]))
      changes[key] = next[key];
  return mutation({ action: "patch", changes });
}
export const saveRecord = (collection, record) =>
  mutation({ action: "save", collection, record });
export const deleteRecord = (collection, id) =>
  mutation({ action: "delete", collection, id });
export const subscribe = (email) =>
  request("/newsletter", { method: "POST", body: { email } });
export const submitMessage = (values) =>
  request("/contact", { method: "POST", body: values });
export const imageData = (file) => upload(file, "cms");
export async function exportSubscribers() {
  const data = await readData();
  const escape = (value) =>
    '"' +
    String(value)
      .replace(/^[=+@-]/, (v) => "'" + v)
      .replaceAll('"', '""') +
    '"';
  const rows = [
    "Email,Subscribed at",
    ...data.subscribers.map((x) => [x.email, x.date].map(escape).join(",")),
  ];
  const url = URL.createObjectURL(
    new Blob([rows.join("\r\n")], { type: "text/csv" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "mannai360-subscribers.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
