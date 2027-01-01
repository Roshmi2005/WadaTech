import { homeNumberSchema } from "../middleware/schemas.js";
import { CITIZENSHIP, HOME_TAX } from "./applicationDetails.js";
import { toStoredFile } from "./marriageApplication.js";

const CITIZENSHIP_FILES = [
  { field: "photo", label: "Applicant photo" },
  { field: "birthCertificate", label: "Birth certificate" },
];

const isBlank = (value) => value === undefined || value === null || String(value).trim() === "";

const readHomeNumber = (body, details) => {
  for (const source of [body, details]) {
    for (const key of ["homeNumber", "home_number"]) {
      if (source?.[key] !== undefined) return { given: true, value: source[key] };
    }
  }
  return { given: false, value: null };
};

/**
 * Resolve the service-specific fields stored outside `details`.
 * `existing` is the stored application when editing one of the same type.
 * Older records may stay empty for fields they never had.
 */
export const buildServiceFields = async ({ type, body = {}, details, files = {}, existing = null, draft = false }) => {
  const errors = [];
  const removed = [];
  const fields = { homeNumber: null, photo: null, birthCertificate: null };
  const { homeNumber: _a, home_number: _b, ...rest } = details || {};

  if (type === HOME_TAX) {
    const { given, value } = readHomeNumber(body, details);
    const previous = existing?.homeNumber || null;
    const mayStayEmpty = draft || (existing && !previous);

    if (existing && !given) {
      fields.homeNumber = previous;
    } else if (!(isBlank(value) && mayStayEmpty)) {
      try {
        fields.homeNumber = await homeNumberSchema.validate(
          isBlank(value) ? undefined : typeof value === "object" ? "" : String(value)
        );
      } catch (error) {
        if (error.name !== "ValidationError") throw error;
        errors.push({ field: "homeNumber", message: error.message });
      }
    }
  }

  for (const { field, label } of CITIZENSHIP_FILES) {
    const upload = files[field]?.[0];
    if (type !== CITIZENSHIP) {
      if (upload) errors.push({ field, message: `${label} upload is only for citizenship applications` });
      continue;
    }
    const previous = existing?.[field] || null;
    if (upload) {
      fields[field] = toStoredFile(upload);
      if (previous) removed.push(previous.path);
    } else if (previous) {
      fields[field] = previous;
    } else if (!draft && !existing) {
      errors.push({ field, message: `${label} is required` });
    }
  }

  const paths = CITIZENSHIP_FILES.map(({ field }) => fields[field]?.path).filter(Boolean);
  return { fields, errors, removed, paths, details: type === HOME_TAX ? rest : details };
};

export const serviceFilePaths = (application) =>
  CITIZENSHIP_FILES.map(({ field }) => application[field]?.path).filter(Boolean);
