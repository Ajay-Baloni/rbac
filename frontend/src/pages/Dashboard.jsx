import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [projectsRes, tasksRes] = await Promise.all([
          axiosClient.get("/projects"),
          axiosClient.get("/tasks"),
        ]);
        if (!cancelled) {
          setProjects(projectsRes.data.projects);
          setTasks(tasksRes.data.tasks);
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || "Failed to load dashboard");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <div className="page-loading">Loading...</div>;
  if (error) return <p className="form-error">{error}</p>;

  const statusCounts = tasks.reduce(
    (acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    },
    { TODO: 0, IN_PROGRESS: 0, DONE: 0 }
  );

  return (
    <div>
      <h1>Welcome, {user.name}</h1>
      <p className="subtitle">
        You are signed in as <span className="badge">{user.role}</span>
      </p>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{projects.length}</span>
          <span className="stat-label">
            {user.role === "USER" ? "Projects you're on" : "Projects"}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{statusCounts.TODO}</span>
          <span className="stat-label">To do</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{statusCounts.IN_PROGRESS}</span>
          <span className="stat-label">In progress</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{statusCounts.DONE}</span>
          <span className="stat-label">Done</span>
        </div>
      </div>

      <div className="dashboard-links">
        <Link to="/projects">View projects &rarr;</Link>
        <Link to="/tasks">{user.role === "USER" ? "View my tasks" : "View tasks"} &rarr;</Link>
      </div>
    </div>
  );
}
