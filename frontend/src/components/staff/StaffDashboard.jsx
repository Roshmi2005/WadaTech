import { Link } from "react-router-dom";
import { RequestsTable } from "./StaffShared";
import { isPendingCash, useStaffApplications, useStaffArea } from "./useStaff";

const StaffDashboard = () => {
  const { user, base, isAdmin } = useStaffArea();
  const { applications, error, loading, decide } = useStaffApplications();
  const pending = applications.filter((r) => r.status === "Pending");

  const stats = [
    { label: "Pending requests", value: pending.length, to: `${base}/requests?status=Pending` },
    { label: "Cash payments to confirm", value: applications.filter(isPendingCash).length, to: `${base}/payments` },
    { label: "Approved", value: applications.filter((r) => r.status === "Approved").length, to: `${base}/requests?status=Approved` },
    { label: "Total requests", value: applications.length, to: `${base}/requests` },
  ];
  if (isAdmin) {
    const collected = applications
      .filter((r) => r.paymentStatus === "Paid")
      .reduce((sum, r) => sum + (r.amount || 0), 0);
    stats.push({ label: "Fees collected", value: `NPR ${collected}`, to: `${base}/payments` });
  }

  return (
    <>
      <section className="staff-hero">
        <h1>Welcome, {user.name || "Staff"}</h1>
        <p>
          {isAdmin ? "Admin dashboard" : "Staff dashboard"} · You have {pending.length} pending
          request{pending.length !== 1 ? "s" : ""} to review.
        </p>
      </section>

      <section className="staff-section">
        {error && <p className="service-error">{error}</p>}
        {loading ? (
          <p>Loading citizen applications...</p>
        ) : (
          <>
            <div className="stat-grid">
              {stats.map((s) => (
                <Link key={s.label} to={s.to} className="stat-card">
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </Link>
              ))}
            </div>
            <h2>Latest Pending Requests</h2>
            {pending.length === 0 ? (
              <p>No pending citizen applications.</p>
            ) : (
              <RequestsTable applications={pending.slice(0, 5)} onDecide={decide} />
            )}
            <div className="action-row">
              <Link to={`${base}/requests`} className="btn-secondary">
                View all requests
              </Link>
              {isAdmin && (
                <Link to={`${base}/users`} className="btn-secondary">
                  View users
                </Link>
              )}
            </div>
          </>
        )}
      </section>
    </>
  );
};

export default StaffDashboard;
