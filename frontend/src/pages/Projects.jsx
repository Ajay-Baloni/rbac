import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function Projects() {
  const { user } = useAuth();
  const canCreate = user.role === "ADMIN" || user.role === "MANAGER";

  const [projects, setProjects] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [managerId, setManagerId] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadProjects() {
    setLoading(true);
    setError("");
    try {
      const res = await axiosClient.get("/projects");
      setProjects(res.data.projects);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (user.role !== "ADMIN") return;
    axiosClient
      .get("/users/assignable")
      .then((res) => setManagers(res.data.users.filter((u) => u.role === "MANAGER")))
      .catch(() => {});
  }, [user.role]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const payload = { name, description: description || undefined };
      if (user.role === "ADMIN") {
        if (!managerId) {
          setFormError("Please choose a manager");
          setSubmitting(false);
          return;
        }
        payload.managerId = Number(managerId);
      }
      await axiosClient.post("/projects", payload);
      setName("");
      setDescription("");
      setManagerId("");
      setShowForm(false);
      loadProjects();
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to create project");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Projects</h1>
        {canCreate && (
          <button onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "New project"}
          </button>
        )}
      </div>

      {showForm && (
        <form className="inline-card" onSubmit={handleCreate}>
          {formError && <p className="form-error">{formError}</p>}
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          {user.role === "ADMIN" && (
            <label>
              Manager
              <select value={managerId} onChange={(e) => setManagerId(e.target.value)} required>
                <option value="">Select a manager</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.email})
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create project"}
          </button>
        </form>
      )}

      {loading && <div className="page-loading">Loading...</div>}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && projects.length === 0 && (
        <p className="empty-hint">No projects to show yet.</p>
      )}

      <div className="card-grid">
        {projects.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="card">
            <h3>{p.name}</h3>
            {p.description && <p className="card-desc">{p.description}</p>}
            <p className="card-meta">Manager: {p.manager.name}</p>
            <p className="card-meta">{p.taskCount ?? 0} task(s)</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
