import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadUsers() {
    setLoading(true);
    setError("");
    try {
      const res = await axiosClient.get("/users");
      setUsers(res.data.users);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleRoleChange(id, role) {
    setSavingId(id);
    try {
      const res = await axiosClient.patch(`/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? res.data.user : u)));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to change role");
    } finally {
      setSavingId(null);
    }
  }

  async function handleStatusToggle(id, isActive) {
    setSavingId(id);
    try {
      const res = await axiosClient.patch(`/users/${id}/status`, { isActive });
      setUsers((prev) => prev.map((u) => (u.id === id ? res.data.user : u)));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to change status");
    } finally {
      setSavingId(null);
    }
  }

  if (loading) return <div className="page-loading">Loading...</div>;
  if (error) return <p className="form-error">{error}</p>;

  return (
    <div>
      <h1>Users</h1>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    disabled={u.id === currentUser.id || savingId === u.id}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="MANAGER">Manager</option>
                    <option value="USER">User</option>
                  </select>
                </td>
                <td>{u.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <button
                    disabled={u.id === currentUser.id || savingId === u.id}
                    onClick={() => handleStatusToggle(u.id, !u.isActive)}
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
