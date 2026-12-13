import { useState, useCallback } from "react";
import { MessageSquare } from "lucide-react";
import { useErp } from "../../context/ErpAuthContext";
import { saveRecord, addTaskComment } from "../../services/erpApi";
import ResourcePage from "../../components/ResourcePage";
import StatusBadge from "../../components/StatusBadge";
import FormDrawer from "../../components/FormDrawer";
const stages = ["To do", "In progress", "Review", "Done"];
export default function Tasks() {
  const { data, can, run } = useErp();
  const [assignee, setAssignee] = useState(""),
    [priority, setPriority] = useState(""),
    [mode, setMode] = useState("Board"),
    [selected, setSelected] = useState(null),
    [text, setText] = useState("");
  const close = useCallback(() => setSelected(null), []);
  const rows = (data.tasks || []).filter(
    (t) =>
      (!assignee || t.assignee === assignee) &&
      (!priority || t.priority === priority),
  );
  const selectedTask = data.tasks?.find((t) => t.id === selected);
  const move = (id, status) => {
    const task = data.tasks.find((t) => t.id === id);
    if (task && task.status !== status)
      run(
        () => saveRecord("tasks", { ...task, status }),
        "Task moved to " + status,
      ).catch(() => {});
  };
  return (
    <ResourcePage
      name="tasks"
      rows={rows}
      extraActions={(row) => (
        <button
          className="icon-button"
          aria-label={"Comments for " + row.title}
          onClick={() => setSelected(row.id)}
        >
          <MessageSquare size={15} />
        </button>
      )}
    >
      <div className="erp-filterbar">
        <label>
          Assignee
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          >
            <option value="">All team members</option>
            {data.employeeOptions.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="">All priorities</option>
            {["Low", "Medium", "High"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <button
          className="button secondary"
          onClick={() => setMode(mode === "Board" ? "List" : "Board")}
        >
          {mode === "Board" ? "Hide board" : "Show board"}
        </button>
      </div>
      {mode === "Board" && (
        <div className="erp-kanban" aria-label="Task board">
          {stages.map((stage) => (
            <section
              key={stage}
              className="erp-kanban-column"
              onDragOver={(e) => {
                if (can("tasks", "edit")) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (can("tasks", "edit"))
                  move(e.dataTransfer.getData("text/plain"), stage);
              }}
            >
              <h2>
                {stage}
                <span>{rows.filter((t) => t.status === stage).length}</span>
              </h2>
              {rows
                .filter((t) => t.status === stage)
                .map((task) => (
                  <article
                    className="erp-task"
                    key={task.id}
                    draggable={can("tasks", "edit")}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", task.id)
                    }
                  >
                    <StatusBadge status={task.priority} />
                    <h3>{task.title}</h3>
                    <p>{task.project}</p>
                    <select
                      aria-label={"Move " + task.title}
                      value={task.status}
                      disabled={!can("tasks", "edit")}
                      onChange={(e) => move(task.id, e.target.value)}
                    >
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <footer>
                      <span>
                        {
                          data.employeeOptions
                            .find((e) => e.id === task.assignee)
                            ?.name.split(" ")[0]
                        }{" "}
                        · {task.dueDate}
                      </span>
                      <button
                        aria-label={"Open comments for " + task.title}
                        onClick={() => setSelected(task.id)}
                      >
                        <MessageSquare size={14} />
                        {task.comments.length}
                      </button>
                    </footer>
                  </article>
                ))}
            </section>
          ))}
        </div>
      )}
      {selectedTask && (
        <FormDrawer title={selectedTask.title} onClose={close}>
          <p>{selectedTask.description}</p>
          <h3>Team conversation</h3>
          {selectedTask.comments.length ? (
            selectedTask.comments.map((c) => (
              <div className="erp-followup" key={c.id}>
                <p>{c.text}</p>
                <small>
                  {c.user} ·{" "}
                  {new Date(c.date).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </small>
              </div>
            ))
          ) : (
            <p>No comments yet. Start the conversation.</p>
          )}
          {can("tasks", "edit") && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await run(
                    () => addTaskComment(selectedTask.id, text),
                    "Comment added",
                  );
                  setText("");
                } catch {}
              }}
            >
              <label className="field">
                Comment
                <textarea
                  required
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
              <button className="button" style={{ marginTop: 16 }}>
                Add comment
              </button>
            </form>
          )}
        </FormDrawer>
      )}
    </ResourcePage>
  );
}
