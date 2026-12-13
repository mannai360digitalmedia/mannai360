import { useState, useCallback } from "react";
import {
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
  Link,
} from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useForm } from "react-hook-form";
import {
  LayoutDashboard,
  Settings,
  Home,
  Users,
  Briefcase,
  MessageSquare,
  Mail,
  Image,
  User,
  LogOut,
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Eye,
  Layers,
} from "lucide-react";
import { useSite } from "../context/SiteContext";
import {
  saveRecord,
  deleteRecord,
  updateData,
  imageData,
  exportSubscribers,
} from "../services/store";
import {
  authenticated,
  currentUser,
  login,
  logout,
  changePassword,
} from "../services/auth";
import { Button, Card, Input, Modal, Table, Badge } from "../components/UI";
import { Logo } from "../components/Layout";
const schemas = {
  services: {
    title: "text",
    description: "textarea",
    detail: "textarea",
    icon: ["Sparkles", "Monitor", "ChartNoAxesCombined", "Layers"],
    image: "image",
    order: "number",
    visible: "checkbox",
  },
  clients: {
    name: "text",
    industry: "text",
    logo: "image",
    image: "image",
    testimonial: "textarea",
    featured: "checkbox",
  },
  projects: {
    title: "text",
    client: "text",
    category: "text",
    image: "image",
    description: "textarea",
    status: ["Completed", "In progress", "Planned"],
  },
  testimonials: { name: "text", role: "text", quote: "textarea" },
  team: { name: "text", role: "text", image: "image", order: "number" },
  stats: { label: "text", value: "number" },
  values: { title: "text", description: "textarea" },
  timeline: { year: "text", title: "text", description: "textarea" },
  settings: {
    company: "text",
    tagline: "text",
    logo: "image",
    email: "email",
    phone: "text",
    address: "textarea",
    instagram: "url",
    linkedin: "url",
    footer: "textarea",
    seoTitle: "text",
    seoDescription: "textarea",
  },
  home: {
    eyebrow: "text",
    heading: "textarea",
    subtext: "textarea",
    primaryCta: "text",
    secondaryCta: "text",
    image: "image",
    showAbout: "checkbox",
    showServices: "checkbox",
    showProjects: "checkbox",
    showStats: "checkbox",
    showClients: "checkbox",
    showTestimonials: "checkbox",
    showCta: "checkbox",
  },
  about: {
    heading: "textarea",
    story: "textarea",
    mission: "textarea",
    vision: "textarea",
  },
};
const label = (s) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
function Editor({ schema, initial = {}, onSave }) {
  const [values, setValues] = useState(initial);
  const { notify } = useSite();
  const set = (k, v) => setValues((old) => ({ ...old, [k]: v }));
  return (
    <form
      className="editor"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await onSave(values);
        } catch (err) {
          notify(err.message);
        }
      }}
    >
      {Object.entries(schema).map(([key, type]) =>
        type === "checkbox" ? (
          <label className="checkbox" key={key}>
            <input
              type="checkbox"
              checked={!!values[key]}
              onChange={(e) => set(key, e.target.checked)}
            />
            {label(key)}
          </label>
        ) : type === "image" ? (
          <div className="field" key={key}>
            <span>{label(key)}</span>
            {values[key] && (
              <img
                className="image-preview"
                src={values[key]}
                alt={label(key) + " preview"}
              />
            )}
            <input
              aria-label={label(key) + " URL"}
              type="text"
              placeholder="https://… or upload an image"
              value={values[key]?.startsWith("data:") ? "" : values[key] || ""}
              onChange={(e) => set(key, e.target.value)}
            />
            <input
              aria-label={"Upload " + label(key)}
              type="file"
              accept="image/*"
              onChange={async (e) => {
                if (!e.target.files[0]) return;
                try {
                  set(key, await imageData(e.target.files[0]));
                } catch (err) {
                  notify(err.message);
                }
              }}
            />
            <small>
              Optimized images up to 2 MB. You can also paste a Media Library
              URL.
            </small>
            {values[key] && (
              <button
                type="button"
                className="text-button"
                onClick={() => set(key, "")}
              >
                Remove image
              </button>
            )}
          </div>
        ) : Array.isArray(type) ? (
          <label className="field" key={key}>
            {label(key)}
            <select
              value={values[key] || type[0]}
              onChange={(e) => set(key, e.target.value)}
            >
              {type.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ) : (
          <Input
            key={key}
            label={label(key)}
            textarea={type === "textarea"}
            rows={4}
            type={type === "textarea" ? undefined : type}
            required
            value={values[key] ?? ""}
            min={type === "number" ? 0 : undefined}
            onChange={(e) =>
              set(
                key,
                type === "number" ? Number(e.target.value) : e.target.value,
              )
            }
          />
        ),
      )}
      <Button type="submit">Save changes</Button>
    </form>
  );
}
function Collection({ name, items, onSave, onDelete }) {
  const { notify } = useSite();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("asc");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const close = useCallback(() => setEditing(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const filtered = items
    .filter((x) =>
      JSON.stringify(x).toLowerCase().includes(search.toLowerCase()),
    )
    .sort(
      (a, b) =>
        String(a.title || a.name || a.label || a.year).localeCompare(
          String(b.title || b.name || b.label || b.year),
        ) * (sort === "asc" ? 1 : -1),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 6));
  const current = Math.min(page, pages);
  return (
    <>
      <div className="admin-toolbar">
        <label className="search">
          <Search size={18} />
          <input
            aria-label={"Search " + name}
            placeholder={"Search " + name + "…"}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          aria-label="Sort records"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="asc">Name: A–Z</option>
          <option value="desc">Name: Z–A</option>
        </select>
        <Button
          onClick={() =>
            setEditing(
              Object.fromEntries(
                Object.entries(schemas[name]).map(([key, type]) => [
                  key,
                  type === "checkbox"
                    ? true
                    : type === "number"
                      ? items.length + 1
                      : Array.isArray(type)
                        ? type[0]
                        : "",
                ]),
              ),
            )
          }
        >
          <Plus size={17} />
          Add {name === "services" ? "service" : name.replace(/s$/, "")}
        </Button>
      </div>
      <Table columns={["Name", "Details", "Actions"]}>
        {filtered.slice((current - 1) * 6, current * 6).map((x) => (
          <tr key={x.id}>
            <td>
              <strong>{x.title || x.name || x.label || x.year}</strong>
            </td>
            <td>
              {x.role ||
                x.category ||
                x.industry ||
                x.description?.slice(0, 70) ||
                x.value ||
                x.quote?.slice(0, 70)}{" "}
              {x.visible === false && <Badge>Hidden</Badge>}
              {x.order != null && <small> · Order {x.order}</small>}
            </td>
            <td>
              <div className="row">
                <button
                  className="icon-button"
                  aria-label={
                    "Edit " + (x.title || x.name || x.label || x.year)
                  }
                  onClick={() => setEditing(x)}
                >
                  <Pencil size={17} />
                </button>
                <button
                  className="icon-button danger"
                  aria-label="Delete record"
                  onClick={() => setDeleting(x)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!filtered.length && (
        <p className="empty">No records found. Add your first item.</p>
      )}
      <div className="pagination">
        <Button
          variant="secondary"
          disabled={current === 1}
          onClick={() => setPage(current - 1)}
        >
          Previous
        </Button>
        <span>
          Page {current} of {pages}
        </span>
        <Button
          variant="secondary"
          disabled={current === pages}
          onClick={() => setPage(current + 1)}
        >
          Next
        </Button>
      </div>
      {editing && (
        <Modal title={"Edit " + name} onClose={close}>
          <Editor
            schema={schemas[name]}
            initial={editing}
            onSave={async (values) => {
              onSave ? await onSave(values) : await saveRecord(name, values);
              notify("Changes saved.");
              setEditing(null);
            }}
          />
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete this item?" onClose={closeDelete}>
          <p>
            This removes the item from your site. This action cannot be undone.
          </p>
          <div className="row">
            <Button variant="secondary" onClick={closeDelete}>
              Keep item
            </Button>
            <Button
              onClick={async () => {
                try {
                  onDelete
                    ? await onDelete(deleting.id)
                    : await deleteRecord(name, deleting.id);
                  setDeleting(null);
                  notify("Item deleted.");
                } catch (e) {
                  notify(e.message);
                }
              }}
            >
              Delete item
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Nested({ parent, name }) {
  const { data } = useSite();
  return (
    <div className="section-small">
      <h2>{label(name)}</h2>
      <Collection
        name={name}
        items={data[parent][name]}
        onSave={async (value) =>
          await updateData((d) => {
            const list = d[parent][name];
            const index = list.findIndex((x) => x.id === value.id);
            if (index < 0) list.push({ ...value, id: crypto.randomUUID() });
            else list[index] = value;
          })
        }
        onDelete={async (id) =>
          await updateData((d) => {
            d[parent][name] = d[parent][name].filter((x) => x.id !== id);
          })
        }
      />
    </div>
  );
}
function Inbox() {
  const { data, notify } = useSite();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const close = useCallback(() => setSelected(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const rows = data.messages
    .filter((x) =>
      [x.email, x.name, x.subject, x.message]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort(
      (a, b) =>
        (new Date(b.date) - new Date(a.date)) * (sort === "newest" ? 1 : -1),
    );
  const max = Math.max(1, Math.ceil(rows.length / 8));
  const current = Math.min(page, max);
  return (
    <>
      <div className="admin-toolbar">
        <Input
          label="Search inbox"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Sort messages"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>
      <Table columns={["From", "Subject", "Status", "Actions"]}>
        {rows.slice((current - 1) * 8, current * 8).map((x) => (
          <tr key={x.id}>
            <td>
              {x.name}
              <small>{x.email}</small>
            </td>
            <td>{x.subject}</td>
            <td>
              <Badge>{x.read ? "Read" : "Unread"}</Badge>
            </td>
            <td>
              <div className="row">
                <button
                  className="icon-button"
                  aria-label="Read message"
                  onClick={async () => {
                    await saveRecord("messages", { ...x, read: true }).catch(
                      (e) => notify(e.message),
                    );
                    setSelected(x);
                  }}
                >
                  <Eye size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label={x.read ? "Mark unread" : "Mark read"}
                  onClick={async () =>
                    await saveRecord("messages", { ...x, read: !x.read }).catch(
                      (e) => notify(e.message),
                    )
                  }
                >
                  <Mail size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Delete message"
                  onClick={() => setDeleting(x)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && (
        <p className="empty">
          Your inbox is clear. Contact form submissions will appear here.
        </p>
      )}
      <div className="pagination">
        <Button disabled={current === 1} onClick={() => setPage(current - 1)}>
          Previous
        </Button>
        <span>
          {current} / {max}
        </span>
        <Button disabled={current === max} onClick={() => setPage(current + 1)}>
          Next
        </Button>
      </div>
      {selected && (
        <Modal title={selected.subject} onClose={close}>
          <p>
            From {selected.name} · {selected.email}
          </p>
          <p>{selected.company}</p>
          <p className="message-body">{selected.message}</p>
          <small>{new Date(selected.date).toLocaleString()}</small>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete message?" onClose={closeDelete}>
          <p>This permanently removes this message.</p>
          <Button
            onClick={async () => {
              try {
                await deleteRecord("messages", deleting.id);
                setDeleting(null);
                notify("Message deleted.");
              } catch (e) {
                notify(e.message);
              }
            }}
          >
            Confirm delete
          </Button>
        </Modal>
      )}
    </>
  );
}
function Subscribers() {
  const { data, notify } = useSite();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("asc");
  const rows = data.subscribers
    .filter((x) => x.email.includes(query.toLowerCase()))
    .sort((a, b) => a.email.localeCompare(b.email) * (sort === "asc" ? 1 : -1));
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const current = Math.min(page, pages);
  return (
    <>
      <div className="admin-toolbar">
        <Input
          label="Search subscribers"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Sort subscribers"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="asc">Email A–Z</option>
          <option value="desc">Email Z–A</option>
        </select>
        <Button
          onClick={() => exportSubscribers().catch((e) => notify(e.message))}
        >
          <Download size={17} />
          Export CSV
        </Button>
      </div>
      <Table columns={["Email", "Subscribed"]}>
        {rows.slice((current - 1) * 10, current * 10).map((x) => (
          <tr key={x.id}>
            <td>{x.email}</td>
            <td>{new Date(x.date).toLocaleString()}</td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="empty">No subscribers yet.</p>}
      <div className="pagination">
        <Button disabled={current === 1} onClick={() => setPage(current - 1)}>
          Previous
        </Button>
        {current} / {pages}
        <Button
          disabled={current === pages}
          onClick={() => setPage(current + 1)}
        >
          Next
        </Button>
      </div>
    </>
  );
}
function Media() {
  const { data, notify } = useSite();
  const [deleting, setDeleting] = useState(null);
  const close = useCallback(() => setDeleting(null), []);
  return (
    <>
      <Card>
        <Input
          label="Upload image (maximum 2 MB)"
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
              const url = await imageData(file);
              await saveRecord("media", { name: file.name, url });
              notify("Image uploaded.");
            } catch (err) {
              notify(err.message);
            }
            e.target.value = "";
          }}
        />
      </Card>
      <div className="grid three section-small">
        {data.media.map((x) => (
          <Card key={x.id}>
            <img className="media-image" src={x.url} alt={x.name} />
            <h3>{x.name}</h3>
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(x.url);
                  notify("Image URL copied.");
                } catch {
                  notify(
                    "Clipboard unavailable. Select and copy the URL below.",
                  );
                }
              }}
            >
              Copy image URL
            </Button>
            <details>
              <summary>Image URL</summary>
              <textarea readOnly value={x.url} aria-label="Image URL" />
            </details>
            <Button variant="text-button" onClick={() => setDeleting(x)}>
              Delete
            </Button>
          </Card>
        ))}
      </div>
      {!data.media.length && (
        <p className="empty">
          Upload your first image to build your media library.
        </p>
      )}
      {deleting && (
        <Modal title="Delete image?" onClose={close}>
          <p>
            This removes the library entry. Existing image links remain
            available.
          </p>
          <Button
            onClick={async () => {
              try {
                await deleteRecord("media", deleting.id);
                setDeleting(null);
                notify("Image removed.");
              } catch (e) {
                notify(e.message);
              }
            }}
          >
            Confirm delete
          </Button>
        </Modal>
      )}
    </>
  );
}
function CopyManager() {
  const { data, notify } = useSite();
  const [group, setGroup] = useState("home");
  return (
    <>
      <label className="field section-small">
        Content area
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="home">Home sections and shared CTA</option>
          <option value="pages">Public pages and legal text</option>
          <option value="layout">Navigation and footer</option>
        </select>
      </label>
      <Card>
        <Editor
          key={group}
          initial={data.copy[group]}
          schema={Object.fromEntries(
            Object.keys(data.copy[group]).map((key) => [key, "textarea"]),
          )}
          onSave={async (values) => {
            await updateData((d) => {
              d.copy[group] = values;
            }, "Public copy updated");
            notify("Page copy saved.");
          }}
        />
      </Card>
    </>
  );
}
function Login() {
  const { notify } = useSite();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  return (
    <div className="login-page">
      <Card>
        <Logo />
        <p className="eyebrow">YOUR CREATIVE WORKSPACE</p>
        <h1>Welcome back.</h1>
        <p>Sign in to manage Mannai360.</p>
        <form
          className="editor"
          onSubmit={handleSubmit(async (v) => {
            try {
              await login(v.email, v.password);
              navigate("/admin", { replace: true });
            } catch (e) {
              notify(e.message);
            }
          })}
        >
          <Input
            label="Email address"
            type="email"
            autoComplete="username"
            {...register("email", { required: "Email is required." })}
            error={errors.email?.message}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            {...register("password", { required: "Password is required." })}
            error={errors.password?.message}
          />
          <Button>Sign in</Button>
        </form>
        <p className="muted">
          Use the account credentials provided by your administrator.
        </p>
        <Link to="/">Back to website</Link>
      </Card>
    </div>
  );
}
const nav = [
  ["", "Overview", LayoutDashboard],
  ["settings", "Site settings", Settings],
  ["copy", "Page copy", Pencil],
  ["home", "Home page", Home],
  ["about", "About page", Users],
  ["services", "Services", Layers],
  ["clients", "Clients", Users],
  ["projects", "Projects", Briefcase],
  ["testimonials", "Testimonials", MessageSquare],
  ["erp", "ERP", LayoutDashboard],
  ["messages", "Inbox", Mail],
  ["subscribers", "Subscribers", Users],
  ["media", "Media library", Image],
  ["profile", "My profile", User],
];
export default function Admin() {
  const { data, notify } = useSite();
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.pathname.split("/")[2] || "";
  if (tab === "login")
    return authenticated() ? <Navigate to="/admin" replace /> : <Login />;
  if (!authenticated()) return <Navigate to="/admin/login" replace />;
  if (currentUser()?.role !== "Admin")
    return <Navigate to="/admin/erp" replace />;
  const section = nav.find((x) => x[0] === tab);
  return (
    <div className="admin-shell">
      <Helmet>
        <title>{section?.[1] || "Not found"} | Mannai360 Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <aside className="admin-sidebar">
        <Logo />
        <p className="eyebrow">WORKSPACE</p>
        <nav aria-label="Admin navigation">
          {nav.map(([path, title, Icon]) => (
            <NavLink key={path} end to={"/admin" + (path ? "/" + path : "")}>
              <Icon size={18} />
              {title}
              {path === "messages" && (
                <span className="inbox-count">
                  {data.messages.filter((x) => !x.read).length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={async () => {
            await logout();
            navigate("/admin/login");
          }}
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-header">
          <span>Your ideas, all in one place.</span>
          <Button to="/" variant="secondary">
            View website
          </Button>
        </header>
        <div className="admin-content">
          <p className="eyebrow">MANNAI360 / WORKSPACE</p>
          <h1>{section?.[1] || "Page not found"}</h1>
          <p className="admin-subtitle">
            {tab
              ? "Make it yours. Changes are saved securely to your server."
              : "Welcome back. Here’s how things are looking."}
          </p>
          {!tab && (
            <>
              <div className="grid four">
                {[
                  ["Messages", data.messages.length, "messages"],
                  ["Clients", data.clients.length, "clients"],
                  ["Projects", data.projects.length, "projects"],
                  ["Services", data.services.length, "services"],
                ].map(([name, count, path]) => (
                  <Link to={"/admin/" + path} key={name}>
                    <Card>
                      <p>{name}</p>
                      <h2 className="metric">{count}</h2>
                      <small>Manage {name.toLowerCase()}</small>
                    </Card>
                  </Link>
                ))}
              </div>
              <Card className="section-small">
                <h2>Recent activity</h2>
                {data.activity.slice(0, 8).map((x) => (
                  <div key={x.id} className="activity">
                    <span>{x.text}</span>
                    <small>{new Date(x.date).toLocaleString()}</small>
                  </div>
                ))}
              </Card>
              <div className="notice">
                Website changes are saved to the shared server database.
              </div>
            </>
          )}
          {["settings", "home", "about"].includes(tab) && (
            <>
              <Card>
                <Editor
                  key={tab}
                  schema={schemas[tab]}
                  initial={data[tab]}
                  onSave={async (values) => {
                    await updateData(
                      (d) => {
                        d[tab] = { ...d[tab], ...values };
                      },
                      label(tab) + " updated",
                    );
                    notify("Changes saved.");
                  }}
                />
              </Card>
              {tab === "home" && <Nested parent="home" name="stats" />}
              {tab === "about" && (
                <>
                  <Nested parent="about" name="values" />
                  <Nested parent="about" name="timeline" />
                  <h2>Team members</h2>
                  <p>Use the order field to rearrange team members.</p>
                  <Collection name="team" items={data.team} />
                </>
              )}
            </>
          )}
          {["services", "clients", "projects", "testimonials"].includes(
            tab,
          ) && <Collection key={tab} name={tab} items={data[tab]} />}
          {tab === "copy" && <CopyManager />}
          {tab === "messages" && <Inbox />}
          {tab === "subscribers" && <Subscribers />}
          {tab === "media" && <Media />}
          {tab === "profile" && (
            <Card>
              <h2>Change password</h2>
              <form
                className="editor"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const values = new FormData(e.currentTarget);
                  if (values.get("next") !== values.get("confirm"))
                    return notify("New passwords do not match.");
                  try {
                    await changePassword(
                      values.get("current"),
                      values.get("next"),
                    );
                    notify("Password changed. Please sign in again.");
                    navigate("/admin/login");
                  } catch (err) {
                    notify(err.message);
                  }
                }}
              >
                <Input
                  label="Current password"
                  name="current"
                  type="password"
                  autoComplete="current-password"
                  required
                />
                <Input
                  label="New password"
                  name="next"
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
                <Input
                  label="Confirm new password"
                  name="confirm"
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
                <Button>Update password</Button>
              </form>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
