import React, { useEffect, useState } from "react";
import "../../styles/staffDashboard.css";
import StaffNavbar from "./StaffNavbar";
import { getUser } from "../../utils/authStorage";
import {
  confirmCashPayment,
  getStaffApplications,
  updateStaffApplicationStatus,
} from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";

const initialPosts = [
  { id: 1, type: "notice", title: "Office closed on Sept 3", date: "2026-09-03", description: "Closed for maintenance." },
  { id: 2, type: "event", title: "Ward Health Camp", date: "2026-09-05", description: "Free health checkup for all citizens." },
];

const StaffDashboard = () => {
  const staffName = getUser()?.name || "Staff";

  const [requests, setRequests] = useState([]);
  const [posts, setPosts] = useState(initialPosts);
  const [postFilter, setPostFilter] = useState("all");
  const [form, setForm] = useState({ type: "notice", title: "", date: "", description: "" });
  const [pendingPayments, setPendingPayments] = useState([]);
  const [requestError, setRequestError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [loadingRequests, setLoadingRequests] = useState(true);

  const pendingCount = requests.filter((r) => r.status === "Pending").length;

  const loadApplications = async () => {
    const apps = await getStaffApplications();
    setRequests(apps);
    setPendingPayments(
      apps.filter((app) => app.paymentMethod === "Cash" && app.paymentStatus === "Pending")
    );
  };

  useEffect(() => {
    const load = async () => {
      try {
        await loadApplications();
      } catch (err) {
        const message = getApiErrorMessage(err, "Could not load citizen applications.");
        setRequestError(message);
        setPaymentError(message);
      } finally {
        setLoadingRequests(false);
      }
    };
    load();
  }, []);

  const handleConfirmPayment = async (id) => {
    try {
      await confirmCashPayment(id);
      await loadApplications();
    } catch (err) {
      setPaymentError(getApiErrorMessage(err, "Could not confirm payment."));
    }
  };

  const updateStatus = async (id, status) => {
    try {
      setRequestError("");
      await updateStaffApplicationStatus(id, status);
      await loadApplications();
    } catch (err) {
      setRequestError(getApiErrorMessage(err, "Could not update application."));
    }
  };

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    if (!form.title || !form.date) return;

    const newPost = { id: Date.now(), ...form };
    setPosts((prev) => [newPost, ...prev]);
    setForm({ type: "notice", title: "", date: "", description: "" });
  };

  const handleDeletePost = (id) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const filteredPosts = postFilter === "all" ? posts : posts.filter((p) => p.type === postFilter);

  return (
    <div>
      <StaffNavbar staffName={staffName} />

      <section id="dashboard" className="staff-hero">
        <h1>Welcome, {staffName}</h1>
        <p>You have {pendingCount} pending request{pendingCount !== 1 ? "s" : ""} to review.</p>
      </section>

      <section id="requests" className="staff-section">
        <h2>Citizen Requests</h2>
        {requestError && <p>{requestError}</p>}

        {loadingRequests ? (
          <p>Loading citizen applications...</p>
        ) : requests.length === 0 ? (
          <p>No citizen applications yet.</p>
        ) : (
          <div className="staff-table-wrap">
            <table className="staff-table">
              <thead>
                <tr>
                  <th>Citizen</th>
                  <th>Service</th>
                  <th>Tracking ID</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req._id}>
                    <td>{req.citizenId?.name || "Citizen"}</td>
                    <td>{req.applicationType}</td>
                    <td>{req.trackingId}</td>
                    <td>
                      {req.createdAt
                        ? new Date(req.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>{req.paymentStatus || "Unpaid"}</td>
                    <td>
                      <span className={`status-badge status-${(req.status || "pending").toLowerCase()}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="staff-action-cell">
                      <button
                        className="approve-btn"
                        disabled={req.status !== "Pending" || req.paymentStatus !== "Paid"}
                        title={
                          req.status === "Pending" && req.paymentStatus !== "Paid"
                            ? "Payment must be received before approval"
                            : undefined
                        }
                        onClick={() => updateStatus(req._id, "Approved")}
                      >
                        Approve
                      </button>
                      <button
                        className="reject-btn"
                        disabled={req.status !== "Pending"}
                        onClick={() => updateStatus(req._id, "Rejected")}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="payments" className="staff-section">
        <h2>Pending Cash Payments</h2>
        {paymentError && <p>{paymentError}</p>}
        {pendingPayments.length === 0 ? (
          <p>No pending cash payments.</p>
        ) : (
          <div className="staff-table-wrap">
            <table className="staff-table">
              <thead>
                <tr>
                  <th>Citizen</th>
                  <th>Service</th>
                  <th>Tracking ID</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingPayments.map((app) => (
                  <tr key={app._id}>
                    <td>{app.citizenId?.name || "Citizen"}</td>
                    <td>{app.applicationType}</td>
                    <td>{app.trackingId}</td>
                    <td>NPR {app.amount}</td>
                    <td>
                      <button
                        className="approve-btn"
                        onClick={() => handleConfirmPayment(app._id)}
                      >
                        Confirm Paid
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="posts" className="staff-section">
        <h2>Notices &amp; Events</h2>

        <form className="post-form" onSubmit={handleAddPost}>
          <select name="type" value={form.type} onChange={handleFormChange}>
            <option value="notice">Notice</option>
            <option value="event">Event</option>
          </select>
          <input
            type="text"
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={handleFormChange}
          />
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleFormChange}
          />
          <input
            type="text"
            name="description"
            placeholder="Short description (optional)"
            value={form.description}
            onChange={handleFormChange}
          />
          <button type="submit">Post</button>
        </form>

        <div className="post-filter">
          <button
            className={postFilter === "all" ? "active" : ""}
            onClick={() => setPostFilter("all")}
          >
            All
          </button>
          <button
            className={postFilter === "notice" ? "active" : ""}
            onClick={() => setPostFilter("notice")}
          >
            Notices
          </button>
          <button
            className={postFilter === "event" ? "active" : ""}
            onClick={() => setPostFilter("event")}
          >
            Events
          </button>
        </div>

        <div className="post-list">
          {filteredPosts.map((post) => (
            <div className="post-card" key={post.id}>
              <span className={`post-tag post-tag-${post.type}`}>{post.type}</span>
              <h3>{post.title}</h3>
              <p className="post-date">{post.date}</p>
              {post.description && <p>{post.description}</p>}
              <button className="delete-post-btn" onClick={() => handleDeletePost(post.id)}>
                Delete
              </button>
            </div>
          ))}
          {filteredPosts.length === 0 && <p>No posts yet.</p>}
        </div>
      </section>
    </div>
  );
};

export default StaffDashboard;
