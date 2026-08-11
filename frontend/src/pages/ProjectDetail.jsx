import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const STATUS_LABEL = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" };

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const canManage = user.role === "ADMIN" || user.role === "MANAGER";

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [projectRes, tasksRes] = await Promise.all([
        axiosClient.get(`/projects/${id}`),
        axiosClient.get(`/tasks?projectId=${id}`),
      ]);
      setProject(projectRes.data.project);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load project");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!canManage) return;
    axiosClient
      .get("/users/assignable")
      .then((res) => setAssignees(res.data.users))
      .catch(() => {});
  }, [canManage]);

  async function handleCreateTask(e) {
    e.preventDefault();
    setFormError("");
    if (!assigneeId) {
      setFormError("Please choose an assignee");
      return;
    }
    setSubmitting(true);
    try {
      await axiosClient.post("/tasks", {
        title,
        description: description || undefined,
        projectId: Number(id),
        assigneeId: Number(assigneeId),
        priority,
      });
      setTitle("");
      setDescription("");
      setAssigneeId("");
      setPriority("MEDIUM");
      setShowForm(false);
      loadAll();
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to create task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteProject() {
    if (!confirm(`Delete project "${project.name}"? This also deletes its tasks.`)) return;
    try {
      await axiosClient.delete(`/projects/${id}`);
      navigate("/projects");
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete project");
    }
  }

  if (loading) return <div className="page-loading">Loading...</div>;
  if (error) return <p className="form-error">{error}</p>;
  if (!project) return null;

  return (
    <div>
      <Link to="/projects" className="back-link">
        &larr; All projects
      </Link>

      <div className="page-header">
        <div>
          <h1>{project.name}</h1>
          <p className="card-meta">Manager: {project.manager.name}</p>
        </div>
        {canManage && (
          <div className="button-row">
            <button onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cancel" : "New task"}
            </button>
            <button className="danger" onClick={handleDeleteProject}>
              Delete project
            </button>
          </div>
        )}
      </div>

      {project.description && <p>{project.description}</p>}

      {showForm && (
        <form className="inline-card" onSubmit={handleCreateTask}>
          {formError && <p className="form-error">{formError}</p>}
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>
            Assignee
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} required>
              <option value="">Select a person</option>
              {assignees.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.role})
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create task"}
          </button>
        </form>
      )}

      <h2>Tasks</h2>
      {tasks.length === 0 && <p className="empty-hint">No tasks in this project yet.</p>}
      <div className="card-grid">
        {tasks.map((t) => (
          <Link key={t.id} to={`/tasks/${t.id}`} className="card">
            <h3>{t.title}</h3>
            <p className="card-meta">Assignee: {t.assignee.name}</p>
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
