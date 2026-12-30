import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CitizenNavbar from "../components/citizen/Navbar";
import { getMyComplaints, submitComplaint } from "../api/complaints";
import { getApiErrorMessage } from "../api/auth";
import { getUser, isAuthenticated } from "../utils/authStorage";
import "../styles/complaint.css";

const complaintCategories = [
  "Infrastructure",
  "Sanitation",
  "Water Supply",
  "Electricity",
  "Public Safety",
  "Administrative",
  "Other",
];

const initialForm = {
  category: "Administrative",
  title: "",
  description: "",
};

const statusClassMap = {
  Pending: "complaint-status-pending",
  "In-Progress": "complaint-status-in-progress",
  Resolved: "complaint-status-resolved",
};

const Complaint = () => {
  const navigate = useNavigate();
  const userName = getUser()?.name || "Citizen";
  const [form, setForm] = useState(initialForm);
  const [complaints, setComplaints] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const load = async () => {
      try {
        const list = await getMyComplaints();
        setComplaints(list);
      } catch (err) {
        setError(getApiErrorMessage(err, "Could not load complaints."));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!form.title || !form.description) {
      setError("Please fill in subject and description.");
      return;
    }

    setSubmitting(true);
    try {
      await submitComplaint({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
      });
      const list = await getMyComplaints();
      setComplaints(list);
      setForm(initialForm);
      setSuccessMessage("Your complaint has been submitted successfully.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not submit complaint."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="complaint-page">
      <CitizenNavbar userName={userName} />

      <section className="complaint-header">
        <h1>Complaints &amp; Inquiries</h1>
        <p className="complaint-description">
          Use this form to raise a concern with your ward office. You can track
          the status of your submission below.
        </p>
      </section>

      <div className="complaint-content">
        <div className="complaint-panel">
          <h2>Submit a Complaint</h2>
          {successMessage && <p className="complaint-success">{successMessage}</p>}
          {error && <p className="auth-error">{error}</p>}

          <form onSubmit={handleSubmit} className="complaint-form">
            <div className="complaint-field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {complaintCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="complaint-field complaint-field-full">
              <label htmlFor="title">Subject</label>
              <input
                id="title"
                name="title"
                type="text"
                placeholder="Short summary of your complaint"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="complaint-field complaint-field-full">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                rows={5}
                placeholder="Describe your complaint in detail (min 10 characters)"
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="complaint-field complaint-field-full">
              <button
                type="submit"
                className="complaint-submit-btn"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </form>
        </div>

        <div className="complaint-panel complaint-list-panel">
          <h2>Your Submissions</h2>

          {loading ? (
            <p className="complaint-empty-state">Loading...</p>
          ) : complaints.length === 0 ? (
            <p className="complaint-empty-state">
              You haven&apos;t submitted anything yet.
            </p>
          ) : (
            <div className="complaint-table-wrap">
              <table className="complaint-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Subject</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((complaint) => (
                    <tr key={complaint._id}>
                      <td>
                        {complaint.createdAt
                          ? new Date(complaint.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td>{complaint.category}</td>
                      <td>{complaint.title}</td>
                      <td>
                        <span
                          className={`complaint-status ${
                            statusClassMap[complaint.status] ||
                            "complaint-status-pending"
                          }`}
                        >
                          {complaint.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Complaint;
