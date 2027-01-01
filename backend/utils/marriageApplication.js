import { marriagePartySchema } from "../middleware/schemas.js";
import {
  MARRIAGE,
  PARTIES,
  MAX_PARTY_DOCUMENTS,
  hasMarriageParties,
  marriageFilePaths,
} from "./applicationDetails.js";

const LABELS = { male: "Male", female: "Female" };

export const toStoredFile = (file) => ({
  path: `/uploads/${file.filename}`,
  name: Buffer.from(file.originalname, "latin1").toString("utf8").slice(0, 200),
  mimeType: file.mimetype,
  size: file.size,
});

export const hasPartyFiles = (files = {}) =>
  PARTIES.some((party) => files[`${party}Photo`]?.length || files[`${party}Documents`]?.length);

/**
 * Validate both parties and merge uploaded files.
 * File references always come from the server: clients can only keep or drop
 * documents that already belong to the same party.
 */
export const buildMarriageDetails = async ({
  details,
  files = {},
  existing = null,
  draft = false,
}) => {
  const errors = [];
  const removed = [];
  const result = {};

  for (const party of PARTIES) {
    const label = LABELS[party];
    const input = details?.[party] && typeof details[party] === "object" ? details[party] : {};
    const previous = existing?.[party] || {};
    const person = {};

    try {
      Object.assign(
        person,
        await marriagePartySchema(label, draft).validate(input, {
          abortEarly: false,
          stripUnknown: true,
        })
      );
    } catch (error) {
      if (error.name !== "ValidationError") throw error;
      error.inner.forEach((e) =>
        errors.push({ field: `details.${party}.${e.path}`, message: e.message })
      );
    }

    const newPhoto = files[`${party}Photo`]?.[0];
    if (newPhoto) {
      person.photo = toStoredFile(newPhoto);
      if (previous.photo) removed.push(previous.photo.path);
    } else if (previous.photo) {
      person.photo = previous.photo;
    } else if (!draft) {
      errors.push({ field: `${party}Photo`, message: `${label} photo is required` });
    }

    const keep = Array.isArray(input.documents)
      ? new Set(input.documents.map((doc) => (typeof doc === "string" ? doc : doc?.path)))
      : null;
    const previousDocs = previous.documents || [];
    const keptDocs = previousDocs.filter((doc) => !keep || keep.has(doc.path));
    previousDocs
      .filter((doc) => !keptDocs.includes(doc))
      .forEach((doc) => removed.push(doc.path));

    person.documents = [
      ...keptDocs,
      ...(files[`${party}Documents`] || []).map(toStoredFile),
    ];
    if (person.documents.length > MAX_PARTY_DOCUMENTS) {
      errors.push({
        field: `${party}Documents`,
        message: `${label} documents cannot exceed ${MAX_PARTY_DOCUMENTS} files`,
      });
    }

    result[party] = person;
  }

  if (result.male.citizenNo && result.male.citizenNo === result.female.citizenNo) {
    errors.push({
      field: "details.female.citizenNo",
      message: "Male and female citizenship numbers must be different",
    });
  }

  if (typeof details?.details === "string" && details.details.trim()) {
    result.details = details.details.trim().slice(0, 2000);
  }
  if (existing?.walletNumber) result.walletNumber = existing.walletNumber;

  return { details: result, errors, removed, paths: marriageFilePaths(result) };
};

export const isStructuredMarriage = (application) =>
  application.applicationType === MARRIAGE && hasMarriageParties(application.details);

export const validationFailure = (res, errors) => {
  return res.status(400).json({
    success: false,
    message: errors[0]?.message || "Validation failed",
    errors,
  });
};
