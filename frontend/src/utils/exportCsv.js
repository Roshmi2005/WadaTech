import { CITIZENSHIP, CITIZENSHIP_FILES, HOME_TAX, PARTIES, PARTY_FIELDS, applicantName, detailRows, hasParties } from "../data/applicationForms";

const cell = (value) => {
  let text = String(value ?? "");
  // Stop spreadsheet apps from running user input as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const fileLabel = (file) => file.name || file.path.split("/").pop();

const partyColumns = PARTIES.flatMap(({ key, label }) => [
  ...PARTY_FIELDS.map((f) => [`${label} ${f.label}`, (d) => d[key]?.[f.name]]),
  [`${label} Photo`, (d) => (d[key]?.photo ? fileLabel(d[key].photo) : "")],
  [`${label} Documents`, (d) => (d[key]?.documents || []).map(fileLabel).join("; ")],
]);

export const exportApplicationsCsv = (applications, filename = "applications.csv") => {
  const extra = [
    ...(applications.some((a) => a.applicationType === HOME_TAX)
      ? [["Home No.", (a) => a.homeNumber]]
      : []),
    ...(applications.some((a) => a.applicationType === CITIZENSHIP)
      ? CITIZENSHIP_FILES.map(({ name, label }) => [label, (a) => (a[name] ? fileLabel(a[name]) : "")])
      : []),
    ...(applications.some(hasParties)
      ? partyColumns.map(([title, get]) => [title, (a) => (hasParties(a) ? get(a.details) : "")])
      : []),
  ];
  const header = [
    "Tracking ID",
    "Service",
    "Applicant",
    "Submitted By",
    "Account Email",
    "Submitted On",
    "Status",
    "Fee (NPR)",
    "Payment Status",
    "Payment Method",
    "Reference",
    "Remarks",
    "Details",
    ...extra.map(([title]) => title),
  ];
  const rows = applications.map((app) => [
    app.trackingId,
    app.applicationType,
    applicantName(app),
    app.citizenId?.name,
    app.citizenId?.email,
    app.createdAt ? new Date(app.createdAt).toISOString().slice(0, 10) : "",
    app.status,
    app.amount,
    app.paymentStatus || "Unpaid",
    app.paymentMethod,
    app.transactionId,
    app.remarks,
    detailRows(app).map(([k, v]) => `${k}: ${v}`).join("; "),
    ...extra.map(([, get]) => get(app)),
  ]);
  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
