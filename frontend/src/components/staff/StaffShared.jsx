import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import "../../styles/staffDashboard.css";
import "../../styles/serviceDetail.css";
import StaffNavbar from "./StaffNavbar";
import Breadcrumbs from "../layout/Breadcrumbs";
import { PostsContext, useStaffArea } from "./useStaff";
import { applicantName, formatDate } from "../../data/applicationForms";

const initialPosts = [
  { id: 1, type: "notice", title: "Office closed on Sept 3", date: "2026-09-03", description: "Closed for maintenance." },
  { id: 2, type: "event", title: "Ward Health Camp", date: "2026-09-05", description: "Free health checkup for all citizens." },
];

/** Layout shared by the /staff and /admin areas. */
export const StaffLayout = () => {
  const posts = useState(initialPosts);
  return (
    <PostsContext.Provider value={posts}>
      <StaffNavbar />
      <main className="page-main">
        <Outlet />
      </main>
    </PostsContext.Provider>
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
  return (
    <div className="staff-table-wrap">
      <table className="staff-table">
        <thead>
          <tr>
            <th>Applicant</th>
            <th>Service</th>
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
