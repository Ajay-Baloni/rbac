import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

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

  async function handleStatusChange(e) {
    const status = e.target.value;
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

  if (loading) return <div className="page-loading">Loading...</div>;
  if (error) return <p className="form-error">{error}</p>;
  if (!task) return null;

  return (
    <div>
      <Link to={`/projects/${task.projectId}`} className="back-link">
        &larr; {task.project?.name || "Project"}
      </Link>

      <div className="page-header">
        <h1>{task.title}</h1>
        {canManage && (
          <button className="danger" onClick={handleDeleteTask}>
            Delete task
          </button>
        )}
      </div>

      {task.description && <p>{task.description}</p>}

      <div className="task-meta-grid">
        <div>
          <span className="card-meta">Assignee</span>
          <p>{task.assignee.name}</p>
        </div>
        <div>
          <span className="card-meta">Priority</span>
          <p>{task.priority}</p>
        </div>
        <div>
          <span className="card-meta">Status</span>
          <select value={task.status} onChange={handleStatusChange} disabled={savingStatus}>
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
          </select>
        </div>
      </div>

      <h2>Comments</h2>
      <div className="comment-list">
        {comments.length === 0 && <p className="empty-hint">No comments yet.</p>}
        {comments.map((c) => (
          <div key={c.id} className="comment">
            <p className="comment-meta">
              <strong>{c.author.name}</strong> &middot;{" "}
              {new Date(c.createdAt).toLocaleString()}
            </p>
            <p>{c.body}</p>
          </div>
        ))}
      </div>

      <form className="comment-form" onSubmit={handleAddComment}>
        <textarea
          placeholder="Add a comment..."
          value={commentBody}
          onChange={(e) => setCommentBody(e.target.value)}
          required
        />
        <button type="submit" disabled={commentSubmitting}>
          {commentSubmitting ? "Posting..." : "Post comment"}
        </button>
      </form>
    </div>
  );
}
