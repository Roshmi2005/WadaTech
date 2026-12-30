import { useEffect, useState } from "react";
import { StaffPage } from "../../components/staff/StaffShared";
import { getUsers } from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";
import { formatDate } from "../../data/applicationForms";

const AdminUsers = () => {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch((err) => setError(getApiErrorMessage(err, "Could not load users.")));
  }, []);

  return (
    <StaffPage title="Users">
      {error ? (
        <p className="service-error">{error}</p>
      ) : !users ? (
        <p>Loading users...</p>
      ) : (
        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.isActive === false ? "Inactive" : "Active"}</td>
                  <td>{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </StaffPage>
  );
};

export default AdminUsers;
