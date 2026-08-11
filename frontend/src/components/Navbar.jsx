import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="navbar-brand">RBAC Task Manager</div>
      <nav className="navbar-links">
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/projects">Projects</NavLink>
        <NavLink to="/tasks">{user.role === "USER" ? "My Tasks" : "Tasks"}</NavLink>
        {user.role === "ADMIN" && <NavLink to="/users">Users</NavLink>}
      </nav>
      <div className="navbar-user">
        <span>
          {user.name} <span className="badge">{user.role}</span>
        </span>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}
