import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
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
import { ProjectsIcon } from "../components/icons";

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
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">
            {user.role === "USER" ? "Projects you have a task in." : "All projects you can see."}
          </p>
        </div>
        {canCreate && (
          <Button variant={showForm ? "outline" : "default"} onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "New project"}
          </Button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 max-w-md rounded-lg border bg-card p-5">
          {formError && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <div className="mb-4 grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="mb-4 grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {user.role === "ADMIN" && (
            <div className="mb-4 grid gap-2">
              <Label>Manager</Label>
              <Select value={managerId} onValueChange={setManagerId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a manager" />
                </SelectTrigger>
                <SelectContent>
                  {managers.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.name} ({m.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create project"}
          </Button>
        </form>
      )}

      {loading && <Spinner />}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!loading && !error && projects.length === 0 && (
        <p className="text-sm text-muted-foreground">No projects to show yet.</p>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="divide-y rounded-lg border bg-card">
          {projects.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <ProjectsIcon />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    Manager: {p.manager.name}
                    {p.description ? ` · ${p.description}` : ""}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-medium text-muted-foreground">
                {p.taskCount ?? 0} task{p.taskCount === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
