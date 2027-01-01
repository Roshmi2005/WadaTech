import { DocumentList, PhotoView } from "./FileViews";
import { CITIZENSHIP, CITIZENSHIP_FILES, HOME_TAX, homeNumberOf, PARTIES, PARTY_FIELDS, detailRows, formatDate, hasParties } from "../../data/applicationForms";

const Rows = ({ rows }) => (
  <dl className="detail-rows">
    {rows.map(([label, value]) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>{value || "—"}</dd>
      </div>
    ))}
  </dl>
);

/** Read-only application view shared by citizen, staff and admin, also used for printing. */
const ApplicationDetails = ({ application }) => {
  const { _id, details = {} } = application;
  const structured = hasParties(application);
  const isCitizenship = application.applicationType === CITIZENSHIP;
  const partyPaths = isCitizenship
    ? CITIZENSHIP_FILES.map(({ name }) => application[name]?.path).filter(Boolean)
    : structured
    ? PARTIES.flatMap(({ key }) =>
        [details[key]?.photo, ...(details[key]?.documents || [])].filter(Boolean).map((f) => f.path)
      )
    : [];
  const otherFiles = (application.attachments || [])
    .filter((path) => !partyPaths.includes(path))
    .map((path) => ({ path }));
  const rows = detailRows(application);

  return (
    <div className="application-details">
      <h3 className="print-only">WadaTech — {application.applicationType} Application</h3>
      <Rows
        rows={[
          ["Tracking ID", application.trackingId],
          ["Service", application.applicationType],
          ...(application.applicationType === HOME_TAX ? [["Home No.", homeNumberOf(application)]] : []),
          ["Submitted On", formatDate(application.createdAt)],
          ["Status", application.status],
          ["Fee", `NPR ${application.amount || 0}`],
          [
            "Payment",
            [application.paymentStatus || "Unpaid", application.paymentMethod].filter(Boolean).join(" · "),
          ],
          ...(application.transactionId ? [["Reference", application.transactionId]] : []),
          ...(application.citizenId?.name
            ? [["Submitted By", `${application.citizenId.name} (${application.citizenId.email})`]]
            : []),
          ...(application.remarks ? [["Remarks", application.remarks]] : []),
        ]}
      />

      {structured && (
        <div className="party-grid">
          {PARTIES.map(({ key, label }) => {
            const party = details[key] || {};
            return (
              <section className="party-card" key={key}>
                <h3>{label}</h3>
                <PhotoView file={party.photo} applicationId={_id} alt={`${label} photo`} />
                <Rows rows={PARTY_FIELDS.map((f) => [f.label, party[f.name]])} />
                <h4>Additional documents</h4>
                <DocumentList files={party.documents || []} applicationId={_id} />
              </section>
            );
          })}
        </div>
      )}

      {rows.length > 0 && (
        <>
          <h3>{structured ? "Other Information" : "Applicant Details"}</h3>
          <Rows rows={rows} />
        </>
      )}

      {isCitizenship && (
        <>
          <h3>Applicant Photo</h3>
          {application.photo ? (
            <>
              <PhotoView file={application.photo} applicationId={_id} alt="Applicant photo" />
              <DocumentList files={[application.photo]} applicationId={_id} />
            </>
          ) : (
            <p className="muted">No photo was uploaded with this application.</p>
          )}
          <h3>Birth Certificate</h3>
          {application.birthCertificate ? (
            <DocumentList files={[application.birthCertificate]} applicationId={_id} />
          ) : (
            <p className="muted">No birth certificate was uploaded with this application.</p>
          )}
        </>
      )}

      {otherFiles.length > 0 && (
        <>
          <h3>Attachments</h3>
          <DocumentList files={otherFiles} applicationId={_id} />
        </>
      )}
    </div>
  );
};

export default ApplicationDetails;
