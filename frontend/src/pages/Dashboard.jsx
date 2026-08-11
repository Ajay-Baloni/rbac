import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import StatusBreakdown from "../components/StatusBreakdown";
import ProjectBarChart from "../components/ProjectBarChart";
import { RoleBadge } from "../components/status";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

  if (loading) return <Spinner />;
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );

  const statusCounts = tasks.reduce(
    (acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    },
    { TODO: 0, IN_PROGRESS: 0, DONE: 0 }
  );

  const stats = [
    { label: user.role === "USER" ? "Projects you're on" : "Projects", value: projects.length },
    { label: "To do", value: statusCounts.TODO },
    { label: "In progress", value: statusCounts.IN_PROGRESS },
    { label: "Done", value: statusCounts.DONE },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome, {user.name}</h1>
      <p className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        You are signed in as <RoleBadge role={user.role} />
      </p>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-l-4 border-l-primary bg-card p-4">
            <span className="block font-mono text-2xl font-medium">{s.value}</span>
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StatusBreakdown counts={statusCounts} />
        <ProjectBarChart
          projects={projects}
          title={user.role === "USER" ? "Your tasks by project" : "Tasks by project"}
        />
      </div>

      <div className="flex gap-6 text-sm font-medium">
        <Link to="/projects" className="text-primary hover:underline">
          View projects &rarr;
        </Link>
        <Link to="/tasks" className="text-primary hover:underline">
          {user.role === "USER" ? "View my tasks" : "View tasks"} &rarr;
        </Link>
      </div>
    </div>
  );
}
