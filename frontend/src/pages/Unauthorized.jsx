import { Link } from "react-router-dom";

export default function Unauthorized() {
  return (
    <div className="empty-state">
      <h1>403 — Not allowed</h1>
      <p>Your role does not have access to this page.</p>
      <Link to="/">Back to dashboard</Link>
    </div>
  );
}
