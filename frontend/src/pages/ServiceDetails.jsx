import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import CitizenNavbar from "../components/citizen/Navbar";
import services from "../data/Services";
import "../styles/serviceDetail.css";
import { slugify } from "../utils/slugify";
import { getUser, isAuthenticated } from "../utils/authStorage";
import {
  getMyApplications,
  submitApplication,
  payApplication,
} from "../api/services";
import { getApiErrorMessage } from "../api/auth";

const tabs = [
  { id: "instructions", label: "Instructions" },
  { id: "apply", label: "Application Form" },
  { id: "payment", label: "Payment" },
  { id: "track", label: "Track Applications" },
];

const PAYMENT_METHODS = [
  {
    id: "eSewa",
    title: "eSewa",
    hint: "Pay instantly with your eSewa wallet.",
  },
  {
    id: "Khalti",
    title: "Khalti",
    hint: "Pay instantly with your Khalti wallet.",
  },
  {
    id: "Cash",
    title: "Cash at Ward Office",
    hint: "Select this and pay in person at the ward counter.",
  },
];

const COMMON_FORM_FIELDS = [
  { name: "fullName", label: "Full Name", type: "text" },
  { name: "citizenshipNo", label: "Citizenship No.", type: "text" },
  { name: "phone", label: "Phone Number", type: "text" },
  { name: "email", label: "Email (optional)", type: "email" },
  { name: "wardNo", label: "Ward No.", type: "text" },
];

const GENERIC_PROCEDURE = [
  "Fill out the application form below with accurate details.",
  "Submit the form and note your tracking ID.",
  "Pay the service fee using eSewa, Khalti, or cash at the ward office.",
  "Track your application status anytime from the 'Track Applications' tab.",
];

const GENERIC_DOCUMENTS = [
  "Citizenship certificate",
  "Recent passport-size photo",
  "Any supporting documents relevant to your request",
];

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : "—";

const isPayable = (app) =>
  (app.paymentStatus || "Unpaid") === "Unpaid" && app.status !== "Rejected";

const ServiceDetail = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const service = services.find((s) => slugify(s.title) === serviceId);
  const userName = getUser()?.name || "Citizen";

  const [activeTab, setActiveTab] = useState("instructions");
  const [formData, setFormData] = useState({ details: "" });
  const [applications, setApplications] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [method, setMethod] = useState("eSewa");
  const [walletNumber, setWalletNumber] = useState("");
  const [pin, setPin] = useState("");
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const loadApplications = async () => {
    if (!service?.applicationType) {
      setApplications([]);
      return;
    }
    const list = await getMyApplications(service.applicationType);
    setApplications(list);
    const unpaid = list.filter(isPayable);
    setSelectedAppId((current) =>
      unpaid.some((app) => app._id === current) ? current : unpaid[0]?._id || ""
    );
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const load = async () => {
      try {
        await loadApplications();
      } catch (err) {
        setError(getApiErrorMessage(err, "Could not load applications."));
      } finally {
        setLoading(false);
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, navigate]);

  if (!service) {
    return (
      <div>
        <CitizenNavbar userName={userName} />
        <div className="service-not-found">
          <h2>Service not found</h2>
          <p>The service you're looking for doesn't exist.</p>
          <Link to="/citizen">Back to Services</Link>
        </div>
      </div>
    );
  }

  if (service.title === "Complaints") {
    return (
      <div>
        <CitizenNavbar userName={userName} />
        <div className="service-not-found">
          <h2>Complaints &amp; Inquiries</h2>
          <p>Submit and track complaints from the inquiries page.</p>
          <Link to="/inquiries">Go to Inquiries</Link>
        </div>
      </div>
    );
  }

  const handleFieldChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      const application = await submitApplication({
        applicationType: service.applicationType,
        details: formData,
      });
      setFormData({ details: "" });
      await loadApplications();
      setSelectedAppId(application._id);
      setSuccessMessage(
        `Application submitted. Tracking ID: ${application.trackingId}. Please complete payment.`
      );
      setActiveTab("payment");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not submit application."));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setError("");
    setReceipt(null);

    if (!selectedAppId) {
      setError("Select an unpaid application to pay.");
      return;
    }

    setPaying(true);
    try {
      const payload =
        method === "Cash"
          ? { method }
          : { method, walletNumber, pin };
      const result = await payApplication(selectedAppId, payload);
      setReceipt(result.data.application);
      setWalletNumber("");
      setPin("");
      await loadApplications();
    } catch (err) {
      setError(getApiErrorMessage(err, "Payment failed."));
    } finally {
      setPaying(false);
    }
  };

  const unpaidApplications = applications.filter(isPayable);
  const selectedApp = applications.find((app) => app._id === selectedAppId);

  return (
    <div>
      <CitizenNavbar userName={userName} />

      <section className="service-header">
        <Link to="/citizen" className="service-back-link">
          &larr; Back to Services
        </Link>
        <h1>{service.title}</h1>
        <p className="service-description">{service.description}</p>
      </section>

      <div className="service-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="service-tab-content">
        {activeTab === "instructions" && (
          <div className="service-card">
            <h2>Procedure</h2>
            <ol>
              {GENERIC_PROCEDURE.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>

            <h2>Documents You May Need</h2>
            <ul>
              {GENERIC_DOCUMENTS.map((doc, i) => (
                <li key={i}>{doc}</li>
              ))}
            </ul>

            <p className="service-fee-note">Service fee: NPR {service.fee}</p>
          </div>
        )}

        {activeTab === "apply" && (
          <div className="service-card">
            <h2>Application Form</h2>
            {successMessage && <p className="service-success">{successMessage}</p>}
            {error && <p className="service-error">{error}</p>}
            <form onSubmit={handleSubmit} className="service-form">
              {COMMON_FORM_FIELDS.map((field) => (
                <div className="service-field" key={field.name}>
                  <label htmlFor={field.name}>{field.label}</label>
                  <input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    value={formData[field.name] || ""}
                    onChange={handleFieldChange}
                    required={field.name !== "email"}
                  />
                </div>
              ))}

              <div className="service-field">
                <label htmlFor="details">Additional Details</label>
                <textarea
                  id="details"
                  name="details"
                  rows={4}
                  placeholder={`Anything specific about your ${service.title.toLowerCase()} request`}
                  value={formData.details || ""}
                  onChange={handleFieldChange}
                />
              </div>

              <button type="submit" className="service-submit-btn" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </form>
          </div>
        )}

        {activeTab === "payment" && (
          <div className="service-card">
            <h2>Payment</h2>
            <p className="service-fee-note">Service fee: NPR {service.fee}</p>
            {error && <p className="service-error">{error}</p>}

            {receipt && (
              <div className="payment-receipt">
                <strong>
                  {receipt.paymentStatus === "Paid"
                    ? "Payment successful"
                    : "Cash payment selected"}
                </strong>
                <p>Tracking ID: {receipt.trackingId}</p>
                <p>Method: {receipt.paymentMethod}</p>
                <p>Amount: NPR {receipt.amount}</p>
                {receipt.transactionId && <p>Reference: {receipt.transactionId}</p>}
                {receipt.paymentStatus === "Pending" && (
                  <p>Pay cash at the ward office and show this tracking ID.</p>
                )}
              </div>
            )}

            {loading ? (
              <p>Loading applications...</p>
            ) : unpaidApplications.length === 0 ? (
              <p>No unpaid applications for this service. Submit a form first.</p>
            ) : (
              <form onSubmit={handlePay} className="service-form">
                <div className="service-field">
                  <label htmlFor="application">Unpaid application</label>
                  <select
                    id="application"
                    value={selectedAppId}
                    onChange={(e) => setSelectedAppId(e.target.value)}
                  >
                    <option value="">Select application</option>
                    {unpaidApplications.map((app) => (
                      <option key={app._id} value={app._id}>
                        {app.trackingId} · {formatDate(app.createdAt)} · NPR{" "}
                        {app.amount || service.fee}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="payment-methods">
                  {PAYMENT_METHODS.map((item) => (
                    <label
                      key={item.id}
                      className={`payment-method ${method === item.id ? "active" : ""}`}
                    >
                      <input
                        type="radio"
                        name="method"
                        value={item.id}
                        checked={method === item.id}
                        onChange={() => setMethod(item.id)}
                      />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.hint}</small>
                      </span>
                    </label>
                  ))}
                </div>

                {method !== "Cash" && (
                  <>
                    <div className="service-field">
                      <label htmlFor="walletNumber">{method} wallet number</label>
                      <input
                        id="walletNumber"
                        type="text"
                        inputMode="numeric"
                        placeholder="98XXXXXXXX"
                        value={walletNumber}
                        onChange={(e) => setWalletNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="service-field">
                      <label htmlFor="pin">{method} PIN</label>
                      <input
                        id="pin"
                        type="password"
                        inputMode="numeric"
                        placeholder="4-digit PIN"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        required
                      />
                    </div>
                    <p className="payment-demo-note">
                      Demo wallet payment for this project. Use any 97/98 number and a
                      4-digit PIN.
                    </p>
                  </>
                )}

                <button
                  type="submit"
                  className="service-submit-btn"
                  disabled={paying || !selectedApp}
                >
                  {paying
                    ? "Processing..."
                    : method === "Cash"
                      ? "Request Cash Payment"
                      : `Pay NPR ${selectedApp?.amount || service.fee} with ${method}`}
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === "track" && (
          <div className="service-card">
            <h2>Your Applications</h2>
            {loading ? (
              <p>Loading applications...</p>
            ) : applications.length === 0 ? (
              <p>You haven't applied for this service yet.</p>
            ) : (
              <table className="service-track-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Submitted On</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Method</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app._id}>
                      <td>{app.trackingId}</td>
                      <td>{formatDate(app.createdAt)}</td>
                      <td>
                        <span
                          className={`track-status track-${(app.status || "pending").toLowerCase()}`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`track-payment track-${(app.paymentStatus || "unpaid").toLowerCase()}`}
                        >
                          {app.paymentStatus || "Unpaid"}
                        </span>
                      </td>
                      <td>{app.paymentMethod || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceDetail;
