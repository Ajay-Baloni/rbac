import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import { StatusBadge, PriorityBadge } from "../components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TasksIcon } from "../components/icons";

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

  if (loading) return <Spinner />;
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  if (!project) return null;

  return (
    <div>
      <Link
        to="/projects"
        className="mb-3 inline-block text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        &larr; All projects
      </Link>

      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
          <p className="text-sm text-muted-foreground">Manager: {project.manager.name}</p>
        </div>
        {canManage && (
          <div className="flex shrink-0 gap-2">
            <Button variant={showForm ? "outline" : "default"} onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cancel" : "New task"}
            </Button>
            <Button variant="outline" className="text-destructive hover:text-destructive" onClick={handleDeleteProject}>
              Delete project
            </Button>
          </div>
        )}
      </div>

      {project.description && (
        <p className="mb-6 text-sm text-muted-foreground">{project.description}</p>
      )}

      {showForm && (
        <form onSubmit={handleCreateTask} className="mb-6 max-w-md rounded-lg border bg-card p-5">
          {formError && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <div className="mb-4 grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="mb-4 grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="mb-4 grid gap-2">
            <Label>Assignee</Label>
            <Select value={assigneeId} onValueChange={setAssigneeId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a person" />
              </SelectTrigger>
              <SelectContent>
                {assignees.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name} ({a.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="mb-4 grid gap-2">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create task"}
          </Button>
        </form>
      )}

      <h2 className="mb-3 text-lg font-semibold">Tasks</h2>
      {tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks in this project yet.</p>}
      {tasks.length > 0 && (
        <div className="divide-y rounded-lg border bg-card">
          {tasks.map((t) => (
            <Link
              key={t.id}
              to={`/tasks/${t.id}`}
              className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <TasksIcon />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    Assignee: {t.assignee.name}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
