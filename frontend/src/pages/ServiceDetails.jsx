import { useState, useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { RoleNavbar } from "../components/layout/Layout";
import Breadcrumbs from "../components/layout/Breadcrumbs";
import MarriageForm from "../components/application/MarriageForm";
import ApplicationDetails from "../components/application/ApplicationDetails";
import NotFound from "./NotFound";
import { servicePath } from "../data/Services";
import {
  MARRIAGE,
  applicantName,
  documentsFor,
  fieldsFor,
  formatDate,
  hasParties,
} from "../data/applicationForms";
import "../styles/serviceDetail.css";
import { currentUser, homeFor } from "../utils/routes";
import {
  getApplication,
  getMyApplications,
  submitApplication,
  payApplication,
} from "../api/services";
import { getApiErrorMessage } from "../api/auth";

const tabs = [
  { id: "instructions", path: "", label: "Instructions" },
  { id: "apply", path: "/apply", label: "Application Form" },
  { id: "payment", path: "/payment", label: "Payment" },
  { id: "track", path: "/track", label: "Track Applications" },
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

const GENERIC_PROCEDURE = [
  "Open the 'Application Form' tab and fill it out with accurate details.",
  "Submit the form and note your tracking ID.",
  "Pay the service fee using eSewa, Khalti, or cash at the ward office.",
  "Track your application status anytime from the 'Track Applications' tab.",
];

const isPayable = (app) =>
  (app.paymentStatus || "Unpaid") === "Unpaid" && app.status !== "Rejected";

const useApplications = (applicationType) => {
  const [applications, setApplications] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = async () => setApplications(await getMyApplications(applicationType));

  useEffect(() => {
    let active = true;
    getMyApplications(applicationType)
      .then((list) => active && setApplications(list))
      .catch((err) => active && setLoadError(getApiErrorMessage(err, "Could not load applications.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [applicationType]);

  return { applications, loadError, loading, reload };
};

const Instructions = ({ service, base }) => {
  const role = currentUser()?.role;
  const canApply = !role || role === "citizen";
  return (
    <div className="service-card">
      <h2>Procedure</h2>
      <ol>
        {GENERIC_PROCEDURE.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>

      <h2>Documents You May Need</h2>
      <ul>
        {documentsFor(service.applicationType).map((doc, i) => (
          <li key={i}>{doc}</li>
        ))}
      </ul>

      <p className="service-fee-note">Service fee: NPR {service.fee}</p>
      <div className="action-row">
        {canApply ? (
          <Link to={`${base}/apply`} className="btn-primary">
            {role ? "Apply Now" : "Log in to Apply"}
          </Link>
        ) : (
          <Link to={`${homeFor(role)}/requests`} className="btn-primary">
            Review Requests
          </Link>
        )}
      </div>
    </div>
  );
};

const ApplyForm = ({ service, base }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ details: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fields = fieldsFor(service.applicationType);
  const isMarriage = service.applicationType === MARRIAGE;

  const goToPayment = (application) =>
    navigate(`${base}/payment`, {
      state: {
        applicationId: application._id,
        message: `Application submitted. Tracking ID: ${application.trackingId}. Please complete payment.`,
      },
    });

  const handleFieldChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const details = { details: formData.details };
      fields.forEach(({ name }) => {
        if (formData[name] !== undefined) details[name] = formData[name];
      });
      goToPayment(await submitApplication({ applicationType: service.applicationType, details }));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not submit application."));
      setSubmitting(false);
    }
  };

  return (
    <div className={isMarriage ? "service-card wide" : "service-card"}>
      <h2>Application Form</h2>
      {error && <p className="service-error">{error}</p>}
      {isMarriage ? (
        <MarriageForm onSaved={goToPayment} />
      ) : (
        <form onSubmit={handleSubmit} className="service-form">
          {fields.map((field) => (
            <div className="service-field" key={field.name}>
              <label htmlFor={field.name}>{field.label}</label>
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                value={formData[field.name] || ""}
                onChange={handleFieldChange}
                required={!field.optional}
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
      )}
    </div>
  );
};

const Payment = ({ service, base }) => {
  const { state } = useLocation();
  const { applications, loadError, loading, reload } = useApplications(service.applicationType);
  const [error, setError] = useState("");
  const [chosenId, setSelectedAppId] = useState(state?.applicationId || "");
  const [method, setMethod] = useState("eSewa");
  const [walletNumber, setWalletNumber] = useState("");
  const [pin, setPin] = useState("");
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const unpaidApplications = applications.filter(isPayable);
  const selectedApp =
    unpaidApplications.find((app) => app._id === chosenId) || unpaidApplications[0];
  const selectedAppId = selectedApp?._id || "";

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
      const payload = method === "Cash" ? { method } : { method, walletNumber, pin };
      const result = await payApplication(selectedAppId, payload);
      setReceipt(result.data.application);
      setWalletNumber("");
      setPin("");
      await reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Payment failed."));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="service-card">
      <h2>Payment</h2>
      <p className="service-fee-note">Service fee: NPR {service.fee}</p>
      {state?.message && !receipt && <p className="service-success">{state.message}</p>}
      {(error || loadError) && <p className="service-error">{error || loadError}</p>}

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
          <p>
            <Link to={`${base}/track/${receipt._id}`} className="text-link">
              View application
            </Link>
          </p>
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
  );
};

const TrackList = ({ service, base }) => {
  const { applications, loadError, loading } = useApplications(service.applicationType);
  return (
    <div className="service-card wide">
      <h2>Your Applications</h2>
      {loadError && <p className="service-error">{loadError}</p>}
      {loading ? (
        <p>Loading applications...</p>
      ) : applications.length === 0 ? (
        !loadError && <p>You haven't applied for this service yet.</p>
      ) : (
        <div className="table-scroll">
          <table className="service-track-table">
            <thead>
              <tr>
                <th>Tracking ID</th>
                <th>Applicant</th>
                <th>Submitted On</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Method</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app._id}>
                  <td>{app.trackingId}</td>
                  <td>{applicantName(app) || "—"}</td>
                  <td>{formatDate(app.createdAt)}</td>
                  <td>
                    <span className={`track-status track-${(app.status || "pending").toLowerCase()}`}>
                      {app.status}
                    </span>
                  </td>
                  <td>
                    <span className={`track-payment track-${(app.paymentStatus || "unpaid").toLowerCase()}`}>
                      {app.paymentStatus || "Unpaid"}
                    </span>
                  </td>
                  <td>{app.paymentMethod || "—"}</td>
                  <td>
                    <Link to={`${base}/track/${app._id}`} className="text-link">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const TrackDetail = ({ service, base, id }) => {
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    getApplication(id)
      .then((app) => {
        if (!active) return;
        if (app.applicationType === service.applicationType) setApplication(app);
        else setMissing(true);
      })
      .catch((err) => {
        if (!active) return;
        if ([400, 404].includes(err.response?.status)) setMissing(true);
        else setError(getApiErrorMessage(err, "Could not load application."));
      });
    return () => {
      active = false;
    };
  }, [id, service.applicationType]);

  if (missing) return <NotFound standalone={false} title="Application not found" />;
  if (error) return <p className="service-error">{error}</p>;
  if (!application) return <p>Loading application...</p>;

  const canEdit =
    hasParties(application) &&
    application.status === "Pending" &&
    application.paymentStatus === "Unpaid";

  return (
    <div className="service-card wide">
      <h2 className="no-print">
        {editing ? "Edit Application" : "Application"} {application.trackingId}
      </h2>
      {message && <p className="service-success no-print">{message}</p>}
      {editing ? (
        <MarriageForm
          application={application}
          onCancel={() => setEditing(false)}
          onSaved={(updated) => {
            setApplication(updated);
            setEditing(false);
            setMessage("Your changes have been saved.");
          }}
        />
      ) : (
        <>
          <div className="action-row no-print">
            {isPayable(application) && (
              <Link to={`${base}/payment`} state={{ applicationId: id }} className="btn-primary">
                Pay Now
              </Link>
            )}
            {canEdit && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setMessage("");
                  setEditing(true);
                }}
              >
                Edit Application
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              Print
            </button>
            <Link to={`${base}/track`} className="btn-secondary">
              Back to List
            </Link>
          </div>
          <ApplicationDetails application={application} />
        </>
      )}
    </div>
  );
};

const ServiceDetail = ({ service, tab = "instructions" }) => {
  const { id } = useParams();
  const base = servicePath(service);
  const role = currentUser()?.role;
  const home = homeFor(role);
  const isStaff = role === "employee" || role === "admin";
  const current = tabs.find((t) => t.id === tab);

  const crumbs = [
    { label: "Home", to: home },
    ...(isStaff ? [] : [{ label: "Services", to: role ? "/citizen/services" : "/services" }]),
    { label: service.title, to: base },
    ...(tab === "instructions" ? [] : [{ label: current.label, to: base + current.path }]),
    ...(id ? [{ label: "Application" }] : []),
  ];

  return (
    <div>
      <RoleNavbar />

      <section className="service-header no-print">
        <Breadcrumbs items={crumbs} />
        <h1>{service.title}</h1>
        <p className="service-description">{service.description}</p>
      </section>

      <nav className="service-tabs no-print" aria-label={`${service.title} pages`}>
        {tabs
          .filter((t) => !isStaff || !t.path)
          .map((t) => (
            <NavLink key={t.id} to={base + t.path} end={!t.path}>
              {t.label}
            </NavLink>
          ))}
      </nav>

      <main className="service-tab-content" key={base}>
        {tab === "instructions" && <Instructions service={service} base={base} />}
        {tab === "apply" && <ApplyForm service={service} base={base} />}
        {tab === "payment" && <Payment service={service} base={base} />}
        {tab === "track" &&
          (id ? (
            <TrackDetail key={id} service={service} base={base} id={id} />
          ) : (
            <TrackList service={service} base={base} />
          ))}
      </main>
    </div>
  );
};

export default ServiceDetail;
