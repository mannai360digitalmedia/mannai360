import { seed } from "../data/seed.js";
const KEY = "mannai360:data:v1";
export function readData() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return structuredClone(seed);
  try {
    const saved = JSON.parse(raw);
    return { ...seed, ...saved, copy: { ...seed.copy, ...saved.copy } };
  } catch {
    throw new Error(
      "Stored content is damaged. Export or clear this site’s browser storage to reset.",
    );
  }
}
export function writeData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "Browser storage is full. Remove unused images and try again.",
    );
  }
  window.dispatchEvent(new Event("mannai360:change"));
}
export function updateData(mutator, activity = "Content updated") {
  const data = readData();
  mutator(data);
  data.activity = [
    { id: crypto.randomUUID(), text: activity, date: new Date().toISOString() },
    ...data.activity,
  ].slice(0, 30);
  writeData(data);
}
export function saveRecord(collection, record) {
  updateData((d) => {
    const index = d[collection].findIndex((x) => x.id === record.id);
    if (index < 0) d[collection].push({ ...record, id: crypto.randomUUID() });
    else d[collection][index] = record;
  }, `${collection} saved`);
}
export function deleteRecord(collection, id) {
  updateData((d) => {
    d[collection] = d[collection].filter((x) => x.id !== id);
  }, `${collection} item deleted`);
}
export function subscribe(email) {
  email = email.trim().toLowerCase();
  if (readData().subscribers.some((x) => x.email === email))
    throw new Error("You’re already subscribed.");
  saveRecord("subscribers", { email, date: new Date().toISOString() });
}
export function submitMessage(values) {
  saveRecord("messages", {
    ...values,
    date: new Date().toISOString(),
    read: false,
  });
}
export async function imageData(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 700 * 1024)
    throw new Error("Please use an optimized image smaller than 700 KB.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}
export function exportSubscribers() {
  const rows = [
    "Email,Subscribed at",
    ...readData().subscribers.map((x) =>
      [x.email, x.date]
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@-]/, "'")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    ),
  ];
  const url = URL.createObjectURL(
    new Blob([rows.join("\r\n")], { type: "text/csv" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "mannai360-subscribers.csv";
  a.click();
  URL.revokeObjectURL(url);
}
