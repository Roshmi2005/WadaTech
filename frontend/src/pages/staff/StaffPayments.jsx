import { Link } from "react-router-dom";
import { StaffPage } from "../../components/staff/StaffShared";
import { isPendingCash, useStaffApplications, useStaffArea } from "../../components/staff/useStaff";
import { confirmCashPayment } from "../../api/services";
import { HOME_TAX, homeNumberOf } from "../../data/applicationForms";

const StaffPayments = () => {
  const { base } = useStaffArea();
  const { applications, error, loading, run } = useStaffApplications();
  const pending = applications.filter(isPendingCash);
  const showHome = pending.some((a) => a.applicationType === HOME_TAX);

  return (
    <StaffPage title="Pending Cash Payments">
      {error && <p className="service-error">{error}</p>}
      {loading ? (
        <p>Loading payments...</p>
      ) : pending.length === 0 ? (
        <p>No pending cash payments.</p>
      ) : (
        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr>
                <th>Citizen</th>
                <th>Service</th>
                {showHome && <th>Home No.</th>}
                <th>Tracking ID</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((app) => (
                <tr key={app._id}>
                  <td>{app.citizenId?.name || "Citizen"}</td>
                  <td>{app.applicationType}</td>
                  {showHome && <td>{app.applicationType === HOME_TAX ? homeNumberOf(app) : "—"}</td>}
                  <td>
                    <Link to={`${base}/requests/${app._id}`} className="text-link">
                      {app.trackingId}
                    </Link>
                  </td>
                  <td>NPR {app.amount}</td>
                  <td>
                    <button
                      className="approve-btn"
                      onClick={() => run(() => confirmCashPayment(app._id), "Could not confirm payment.")}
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
    </StaffPage>
  );
};

export default StaffPayments;
