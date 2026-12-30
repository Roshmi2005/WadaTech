import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DecisionButtons, StaffPage } from "../../components/staff/StaffShared";
import { isPendingCash, useStaffArea } from "../../components/staff/useStaff";
import ApplicationDetails from "../../components/application/ApplicationDetails";
import NotFound from "../NotFound";
import { confirmCashPayment, getStaffApplication, updateStaffApplicationStatus } from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";
import { exportApplicationsCsv } from "../../utils/exportCsv";

const StaffReview = () => {
  const { id } = useParams();
  const { base } = useStaffArea();
  const [app, setApp] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setApp(null);
    setMissing(false);
    getStaffApplication(id)
      .then((data) => active && setApp(data))
      .catch((err) => {
        if (!active) return;
        if ([400, 404].includes(err.response?.status)) setMissing(true);
        else setError(getApiErrorMessage(err, "Could not load application."));
      });
    return () => {
      active = false;
    };
  }, [id]);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      setApp(await getStaffApplication(id));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update application."));
    } finally {
      setBusy(false);
    }
  };

  if (missing) return <NotFound standalone={false} title="Application not found" />;

  return (
    <StaffPage
      title={app ? `${app.applicationType} · ${app.trackingId}` : "Review Request"}
      crumbs={[{ label: "Requests", to: `${base}/requests` }]}
    >
      {error && <p className="service-error">{error}</p>}
      {!app ? (
        !error && <p>Loading application...</p>
      ) : (
        <div className="service-card wide">
          <div className="action-row no-print">
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              Print
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => exportApplicationsCsv([app], `${app.trackingId}.csv`)}
            >
              Export CSV
            </button>
            <Link to={`${base}/requests`} className="btn-secondary">
              Back to Requests
            </Link>
          </div>

          <ApplicationDetails application={app} />

          {app.status === "Pending" && (
            <div className="review-panel no-print">
              <h3>Decision</h3>
              {isPendingCash(app) ? (
                <div className="action-row">
                  <span>Cash payment of NPR {app.amount} is awaiting confirmation.</span>
                  <button
                    type="button"
                    className="approve-btn"
                    disabled={busy}
                    onClick={() => run(() => confirmCashPayment(id))}
                  >
                    Confirm Paid
                  </button>
                </div>
              ) : (
                app.paymentStatus !== "Paid" && (
                  <p className="muted">Payment must be received before approval.</p>
                )
              )}
              <div className="service-field">
                <label htmlFor="remarks">Remarks (optional)</label>
                <textarea
                  id="remarks"
                  rows={2}
                  maxLength={500}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>
              <div className="action-row">
                <DecisionButtons
                  app={app}
                  busy={busy}
                  onDecide={(status) => run(() => updateStaffApplicationStatus(id, status, remarks))}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </StaffPage>
  );
};

export default StaffReview;
