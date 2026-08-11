import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import { PriorityBadge } from "../components/status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [commentBody, setCommentBody] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const canManage = user.role === "ADMIN" || user.role === "MANAGER";

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [taskRes, commentsRes] = await Promise.all([
        axiosClient.get(`/tasks/${id}`),
        axiosClient.get(`/tasks/${id}/comments`),
      ]);
      setTask(taskRes.data.task);
      setComments(commentsRes.data.comments);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load task");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleStatusChange(status) {
    setSavingStatus(true);
    try {
      const res = await axiosClient.patch(`/tasks/${id}`, { status });
      setTask(res.data.task);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleDeleteTask() {
    if (!confirm(`Delete task "${task.title}"?`)) return;
    try {
      await axiosClient.delete(`/tasks/${id}`);
      navigate(`/projects/${task.projectId}`);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete task");
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setCommentSubmitting(true);
    try {
      const res = await axiosClient.post(`/tasks/${id}/comments`, { body: commentBody });
      setComments((prev) => [...prev, res.data.comment]);
      setCommentBody("");
    } catch (err) {
      alert(err.response?.data?.error || "Failed to add comment");
    } finally {
      setCommentSubmitting(false);
    }
  }

  if (loading) return <Spinner />;
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  if (!task) return null;

  return (
    <div>
      <Link
        to={`/projects/${task.projectId}`}
        className="mb-3 inline-block text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        &larr; {task.project?.name || "Project"}
      </Link>

      <div className="mb-4 flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{task.title}</h1>
        {canManage && (
          <Button
            variant="outline"
            className="shrink-0 text-destructive hover:text-destructive"
            onClick={handleDeleteTask}
          >
            Delete task
          </Button>
        )}
      </div>

      {task.description && <p className="mb-6 text-sm text-muted-foreground">{task.description}</p>}

      <div className="mb-8 grid grid-cols-1 gap-6 rounded-lg border bg-card p-5 sm:grid-cols-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Assignee
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            <Avatar className="size-6">
              <AvatarFallback className="text-[10px]">
                {task.assignee.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm">{task.assignee.name}</span>
          </div>
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Priority
          </span>
          <div className="mt-1.5">
            <PriorityBadge priority={task.priority} />
          </div>
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Status
          </span>
          <div className="mt-1.5">
            <Select value={task.status} onValueChange={handleStatusChange} disabled={savingStatus}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODO">To do</SelectItem>
                <SelectItem value="IN_PROGRESS">In progress</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Comments</h2>
      <div className="mb-4 flex flex-col gap-3">
        {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
        {comments.map((c) => (
          <div key={c.id} className="rounded-lg border bg-card p-3.5">
            <p className="mb-1 font-mono text-xs text-muted-foreground">
              <strong className="font-medium text-foreground">{c.author.name}</strong> &middot;{" "}
              {new Date(c.createdAt).toLocaleString()}
            </p>
            <p className="text-sm">{c.body}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddComment} className="flex max-w-lg flex-col gap-2">
        <Textarea
          placeholder="Add a comment..."
          value={commentBody}
          onChange={(e) => setCommentBody(e.target.value)}
          required
        />
        <Button type="submit" disabled={commentSubmitting} className="self-start">
          {commentSubmitting ? "Posting..." : "Post comment"}
        </Button>
      </form>
    </div>
  );
}
