import { useSearchParams } from "react-router-dom";
import { RequestsTable, StaffPage } from "../../components/staff/StaffShared";
import { useStaffApplications } from "../../components/staff/useStaff";
import { applicantName } from "../../data/applicationForms";
import { exportApplicationsCsv } from "../../utils/exportCsv";

const StaffRequests = () => {
  const { applications, error, loading, decide } = useStaffApplications();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const service = params.get("service") || "";
  const query = params.get("q") || "";

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const services = [...new Set(applications.map((a) => a.applicationType))].sort();
  const needle = query.trim().toLowerCase();
  const visible = applications.filter(
    (a) =>
      (!status || a.status === status) &&
      (!service || a.applicationType === service) &&
      (!needle ||
        [a.trackingId, a.homeNumber, applicantName(a), a.citizenId?.name, a.citizenId?.email]
          .join(" ")
          .toLowerCase()
          .includes(needle))
  );

  return (
    <StaffPage title="Citizen Requests">
      {error && <p className="service-error">{error}</p>}
      <div className="post-form">
        <input
          type="text"
          aria-label="Search requests"
          placeholder="Search by tracking ID, name, email or home no."
          value={query}
          onChange={(e) => setFilter("q", e.target.value)}
        />
        <select aria-label="Filter by service" value={service} onChange={(e) => setFilter("service", e.target.value)}>
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Filter by status" value={status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">All statuses</option>
          {["Pending", "Approved", "Rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          className="btn-secondary export-btn"
          disabled={!visible.length}
          onClick={() => exportApplicationsCsv(visible)}
        >
          Export CSV
        </button>
      </div>

      {loading ? (
        <p>Loading citizen applications...</p>
      ) : visible.length === 0 ? (
        <p>{applications.length ? "No requests match these filters." : "No citizen applications yet."}</p>
      ) : (
        <RequestsTable applications={visible} onDecide={decide} />
      )}
    </StaffPage>
  );
};

export default StaffRequests;
