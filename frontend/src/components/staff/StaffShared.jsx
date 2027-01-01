import { Link, Outlet } from "react-router-dom";
import "../../styles/staffDashboard.css";
import "../../styles/serviceDetail.css";
import StaffNavbar from "./StaffNavbar";
import Breadcrumbs from "../layout/Breadcrumbs";
import { useStaffArea } from "./useStaff";
import { HOME_TAX, applicantName, formatDate, homeNumberOf } from "../../data/applicationForms";

/** Layout shared by the /staff and /admin areas. */
export const StaffLayout = () => {
  return (
    <>
      <StaffNavbar />
      <main className="page-main">
        <Outlet />
      </main>
    </>
  );
};

export const StaffPage = ({ title, crumbs = [], children }) => {
  const { base } = useStaffArea();
  return (
    <section className="staff-section">
      <div className="no-print">
        <Breadcrumbs items={[{ label: "Dashboard", to: base }, ...crumbs, { label: title }]} />
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
};

export const DecisionButtons = ({ app, onDecide, busy = false }) => (
  <>
    <button
      type="button"
      className="approve-btn"
      disabled={busy || app.status !== "Pending" || app.paymentStatus !== "Paid"}
      title={
        app.status === "Pending" && app.paymentStatus !== "Paid"
          ? "Payment must be received before approval"
          : undefined
      }
      onClick={() => onDecide("Approved")}
    >
      Approve
    </button>
    <button
      type="button"
      className="reject-btn"
      disabled={busy || app.status !== "Pending"}
      onClick={() => onDecide("Rejected")}
    >
      Reject
    </button>
  </>
);

export const RequestsTable = ({ applications, onDecide }) => {
  const { base } = useStaffArea();
  const showHome = applications.some((a) => a.applicationType === HOME_TAX);
  return (
    <div className="staff-table-wrap">
      <table className="staff-table">
        <thead>
          <tr>
            <th>Applicant</th>
            <th>Service</th>
            {showHome && <th>Home No.</th>}
            <th>Tracking ID</th>
            <th>Date</th>
            <th>Payment</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((req) => (
            <tr key={req._id}>
              <td>{applicantName(req) || req.citizenId?.name || "Citizen"}</td>
              <td>{req.applicationType}</td>
              {showHome && <td>{req.applicationType === HOME_TAX ? homeNumberOf(req) : "—"}</td>}
              <td>{req.trackingId}</td>
              <td>{formatDate(req.createdAt)}</td>
              <td>{req.paymentStatus || "Unpaid"}</td>
              <td>
                <span className={`status-badge status-${(req.status || "pending").toLowerCase()}`}>
                  {req.status}
                </span>
              </td>
              <td className="staff-action-cell">
                <Link to={`${base}/requests/${req._id}`} className="review-btn">
                  Review
                </Link>
                <DecisionButtons app={req} onDecide={(status) => onDecide(req._id, status)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
