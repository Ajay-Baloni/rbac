import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const STATUS_LABEL = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" };

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    axiosClient
      .get("/tasks")
      .then((res) => {
        if (!cancelled) setTasks(res.data.tasks);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || "Failed to load tasks");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTasks = tasks.filter((t) => statusFilter === "ALL" || t.status === statusFilter);

  return (
    <div>
      <div className="page-header">
        <h1>{user.role === "USER" ? "My Tasks" : "Tasks"}</h1>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All statuses</option>
          <option value="TODO">To do</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="DONE">Done</option>
        </select>
      </div>

      {loading && <div className="page-loading">Loading...</div>}
      {error && <p className="form-error">{error}</p>}
      {!loading && !error && visibleTasks.length === 0 && (
        <p className="empty-hint">No tasks to show.</p>
      )}

      <div className="card-grid">
        {visibleTasks.map((t) => (
          <Link key={t.id} to={`/tasks/${t.id}`} className="card">
            <h3>{t.title}</h3>
            <p className="card-meta">Project: {t.project?.name}</p>
            {user.role !== "USER" && <p className="card-meta">Assignee: {t.assignee.name}</p>}
            <p className="card-meta">
              <span className={`status-pill status-${t.status.toLowerCase()}`}>
                {STATUS_LABEL[t.status]}
              </span>{" "}
              &middot; {t.priority}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
