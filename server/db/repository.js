import { tables } from "./schema.js";
export const decode = (value) =>
  typeof value === "string" ? JSON.parse(value) : value;
const clean = (row) => {
  const { _version, ...value } = row;
  return value;
};
export async function lockWorkspace(db, name) {
  const [rows] = await db.execute(
    "SELECT payload,revision FROM workspace_state WHERE name=? FOR UPDATE",
    [name],
  );
  if (!rows.length)
    throw Error("Database has not been seeded. Run npm run db:seed.");
  return {
    payload: decode(rows[0].payload),
    revision: Number(rows[0].revision),
  };
}
export async function loadErp(db) {
  const [settings] = await db.execute(
    "SELECT payload FROM workspace_state WHERE name='erp'",
  );
  if (!settings.length) throw Error("ERP database has not been seeded.");
  const state = decode(settings[0].payload);
  for (const name of Object.keys(tables)) {
    const [rows] = await db.query(
      "SELECT id,payload,row_version FROM erp_" +
        name +
        (name === "audit" ? " ORDER BY timestamp DESC" : ""),
    );
    state[name] = rows.map((row) => ({
      ...decode(row.payload),
      id: row.id,
      _version: Number(row.row_version),
    }));
  }
  return state;
}
export async function persistErp(db, before, after) {
  for (const [name, def] of Object.entries(tables)) {
    const old = new Map((before[name] || []).map((r) => [r.id, r]));
    for (const record of after[name] || []) {
      const previous = old.get(record.id),
        value = clean(record);
      if (previous && JSON.stringify(clean(previous)) === JSON.stringify(value))
        continue;
      const keys = Object.keys(def.columns),
        values = keys.map((key) => def.columns[key][1](value) ?? null);
      if (previous) {
        if (name === "audit") throw Error("Audit entries are immutable.");
        await db.execute(
          "UPDATE erp_" +
            name +
            " SET payload=?,row_version=row_version+1" +
            keys.map((k) => "," + k + "=?").join("") +
            " WHERE id=?",
          [JSON.stringify(value), ...values, record.id],
        );
      } else
        await db.execute(
          "INSERT INTO erp_" +
            name +
            " (id,payload" +
            keys.map((k) => "," + k).join("") +
            ") VALUES (" +
            Array(2 + keys.length)
              .fill("?")
              .join(",") +
            ")",
          [record.id, JSON.stringify(value), ...values],
        );
    }
  }
  for (const name of Object.keys(tables).reverse()) {
    const ids = new Set((after[name] || []).map((r) => r.id));
    for (const record of before[name] || [])
      if (!ids.has(record.id)) {
        if (name === "audit") throw Error("Audit entries cannot be deleted.");
        await db.execute("DELETE FROM erp_" + name + " WHERE id=?", [
          record.id,
        ]);
      }
  }
  const { company, permissions } = after;
  await db.execute(
    "UPDATE workspace_state SET payload=?,revision=revision+1 WHERE name='erp'",
    [JSON.stringify({ version: 1, company, permissions })],
  );
}
export async function loadCms(db) {
  const [rows] = await db.execute(
    "SELECT payload,revision FROM workspace_state WHERE name='cms'",
  );
  if (!rows.length) throw Error("Website database has not been seeded.");
  const value = decode(rows[0].payload);
  for (const key of ["messages", "subscribers", "media"]) {
    const [items] = await db.query("SELECT payload FROM cms_" + key);
    value[key] = items.map((r) => decode(r.payload));
  }
  value._revision = Number(rows[0].revision);
  return value;
}
export async function persistCms(db, data) {
  const {
    _revision,
    messages = [],
    subscribers = [],
    media = [],
    ...publicData
  } = data;
  await db.execute(
    "UPDATE workspace_state SET payload=?,revision=revision+1 WHERE name='cms'",
    [JSON.stringify(publicData)],
  );
  for (const [name, items] of Object.entries({
    messages,
    subscribers,
    media,
  })) {
    const [rows] = await db.query("SELECT id FROM cms_" + name);
    const existing = new Set(rows.map((r) => r.id)),
      ids = new Set(items.map((i) => i.id));
    for (const row of rows)
      if (!ids.has(row.id))
        await db.execute("DELETE FROM cms_" + name + " WHERE id=?", [row.id]);
    for (const item of items) {
      if (existing.has(item.id))
        await db.execute(
          "UPDATE cms_" +
            name +
            " SET payload=?" +
            (name === "subscribers" ? ",email=?" : "") +
            " WHERE id=?",
          [
            JSON.stringify(item),
            ...(name === "subscribers" ? [item.email] : []),
            item.id,
          ],
        );
      else
        await db.execute(
          "INSERT INTO cms_" +
            name +
            " (id,payload" +
            (name === "subscribers" ? ",email" : "") +
            ") VALUES (?,?" +
            (name === "subscribers" ? ",?" : "") +
            ")",
          [
            item.id,
            JSON.stringify(item),
            ...(name === "subscribers" ? [item.email] : []),
          ],
        );
    }
  }
}
export const publicCms = (data) => {
  const { messages, subscribers, media, activity, _revision, ...content } =
    data;
  content.services = (content.services || []).filter((s) => s.visible);
  return content;
};
