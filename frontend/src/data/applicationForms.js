export const BIRTH = "Birth Certificate";
export const MARRIAGE = "Marriage Certificate";
export const CITIZENSHIP = "Nagarita";
export const HOME_TAX = "Home Tax";

const NO_CITIZEN_NUMBER = [BIRTH, CITIZENSHIP];

const COMMON_FIELDS = [
  { name: "fullName", label: "Full Name", type: "text" },
  { name: "citizenshipNo", label: "Citizenship No.", type: "text" },
  { name: "phone", label: "Phone Number", type: "text" },
  { name: "email", label: "Email (optional)", type: "email", optional: true },
  { name: "wardNo", label: "Ward No.", type: "text" },
];

const FIELDS_WITHOUT_CITIZEN_NUMBER = [
  { name: "fullName", label: "Full Name", type: "text" },
  { name: "phone", label: "Phone Number", type: "text" },
  { name: "email", label: "Email (optional)", type: "email", optional: true },
  { name: "wardNo", label: "Ward No.", type: "text" },
];

const HOME_TAX_FIELDS = [
  ...COMMON_FIELDS,
  { name: "homeNumber", label: "Home No.", type: "text", placeholder: "e.g. 12/A" },
];

export const fieldsFor = (type) => {
  if (NO_CITIZEN_NUMBER.includes(type)) return FIELDS_WITHOUT_CITIZEN_NUMBER;
  return type === HOME_TAX ? HOME_TAX_FIELDS : COMMON_FIELDS;
};

export const homeNumberError = (value) => {
  const text = (value || "").trim();
  if (!text) return "Home number is required";
  if (!/^[A-Za-z0-9][A-Za-z0-9/ -]{0,19}$/.test(text))
    return 'Home number must be 1-20 characters using letters, digits, "-", "/" or spaces';
  return "";
};

export const homeNumberOf = (app) => app.homeNumber || "Not provided";

const GENERIC_DOCUMENTS = [
  "Citizenship certificate",
  "Recent passport-size photo",
  "Any supporting documents relevant to your request",
];

export const documentsFor = (type) => {
  if (type === BIRTH)
    return [
      "Birth record or hospital discharge summary",
      "Any supporting documents relevant to your request",
    ];
  if (type === CITIZENSHIP)
    return [
      "A recent passport-size photo (JPEG, PNG or WebP)",
      "Your birth certificate (PDF or image)",
    ];
  if (type === MARRIAGE)
    return [
      "Citizenship number of both the male and female applicant",
      "A recent photo of each applicant (JPEG, PNG or WebP)",
      "Any additional supporting documents (PDF or image)",
    ];
  return GENERIC_DOCUMENTS;
};

export const PARTIES = [
  { key: "male", label: "Male" },
  { key: "female", label: "Female" },
];

export const PARTY_FIELDS = [
  { name: "fullName", label: "Full Name", type: "text", placeholder: "e.g. Ram Sharma" },
  { name: "citizenNo", label: "Citizenship Number", type: "text", placeholder: "e.g. 12-01-75-01234" },
  { name: "phone", label: "Phone", type: "tel", placeholder: "98XXXXXXXX" },
  { name: "email", label: "Email", type: "email", placeholder: "name@example.com" },
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_DOCUMENTS = 5;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const DOCUMENT_TYPES = [...PHOTO_TYPES, "application/pdf"];

export const CITIZENSHIP_FILES = [
  { name: "photo", label: "Applicant Photo", types: PHOTO_TYPES, hint: "Passport-size JPEG, PNG or WebP, up to 5 MB" },
  { name: "birthCertificate", label: "Birth Certificate", types: DOCUMENT_TYPES, hint: "PDF, JPEG, PNG or WebP, up to 5 MB" },
];

export const fileError = (file, allowed) => {
  if (!allowed.includes(file.type))
    return `"${file.name}" must be ${allowed.includes("application/pdf") ? "a PDF or " : ""}a JPEG, PNG or WebP image.`;
  if (file.size > MAX_FILE_SIZE) return `"${file.name}" is larger than 5 MB.`;
  return "";
};

export const validateMarriage = (form) => {
  const errors = {};
  PARTIES.forEach(({ key, label }) => {
    const p = form[key];
    const set = (field, message) => (errors[`${key}.${field}`] = `${label} ${message}`);
    const name = p.fullName.trim();
    if (!name) set("fullName", "full name is required");
    else if (name.length < 2 || name.length > 100) set("fullName", "full name must be 2-100 characters");
    if (!p.citizenNo.trim()) set("citizenNo", "citizenship number is required");
    else if (!/^[0-9][0-9/ -]{2,28}[0-9]$/.test(p.citizenNo.trim()))
      set("citizenNo", 'citizenship number must be 4-30 characters using digits, "-", "/" or spaces');
    if (!p.phone.trim()) set("phone", "phone is required");
    else if (!/^(97|98)\d{8}$/.test(p.phone.trim())) set("phone", "phone must be 10 digits starting with 97 or 98");
    if (!p.email.trim()) set("email", "email is required");
    else if (!/^\S+@\S+\.\S+$/.test(p.email.trim())) set("email", "email is invalid");
    if (!p.photo) set("photo", "photo is required");
  });
  if (!errors["female.citizenNo"] && form.male.citizenNo.trim() === form.female.citizenNo.trim())
    errors["female.citizenNo"] = "Male and female citizenship numbers must be different";
  return errors;
};

export const hasParties = (app) =>
  app.applicationType === MARRIAGE && PARTIES.some(({ key }) => app.details?.[key]);

const CITIZEN_NUMBER_KEY = /^(citizen(ship)?)(card|cert(ificate)?)?(id|no|num|number)?$/i;
const isCitizenNumberKey = (key) => CITIZEN_NUMBER_KEY.test(key.replace(/[\s_.-]/g, ""));

const LABELS = {
  ...Object.fromEntries(COMMON_FIELDS.map((f) => [f.name, f.label.replace(" (optional)", "")])),
  details: "Additional Details",
  walletNumber: "Wallet Number",
};

const humanize = (key) =>
  LABELS[key] || key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

/** Flat [label, value] rows for an application's general details. */
export const detailRows = (app) =>
  Object.entries(app.details || {})
    .filter(([key, value]) => {
      if (value === "" || value === null || value === undefined) return false;
      if (hasParties(app) && (key === "male" || key === "female")) return false;
      return !(NO_CITIZEN_NUMBER.includes(app.applicationType) && isCitizenNumberKey(key));
    })
    .map(([key, value]) => [humanize(key), typeof value === "object" ? JSON.stringify(value) : String(value)]);

export const applicantName = (app) => {
  if (hasParties(app))
    return PARTIES.map(({ key }) => app.details[key]?.fullName).filter(Boolean).join(" & ");
  return app.details?.fullName || app.details?.childName || "";
};

export const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : "—");
