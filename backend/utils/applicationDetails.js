export const BIRTH = "Birth Certificate";
export const MARRIAGE = "Marriage Certificate";
export const PARTIES = ["male", "female"];
export const MAX_PARTY_DOCUMENTS = 5;

// Matches citizenshipNo, citizenNo, citizen_id, citizenshipNumber, etc.
const CITIZEN_NUMBER_KEY = /^(citizen(ship)?)(card|cert(ificate)?)?(id|no|num|number)?$/i;

export const isCitizenNumberKey = (key) =>
  CITIZEN_NUMBER_KEY.test(String(key).replace(/[\s_.-]/g, ""));

/** Birth certificates never carry a citizenship number. */
export const stripCitizenNumber = (value) => {
  if (Array.isArray(value)) return value.map(stripCitizenNumber);
  if (!value || typeof value !== "object" || value instanceof Date) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !isCitizenNumberKey(key))
      .map(([key, inner]) => [key, stripCitizenNumber(inner)])
  );
};

export const sanitizeDetails = (applicationType, details) =>
  applicationType === BIRTH ? stripCitizenNumber(details) : details;

export const hasMarriageParties = (details) =>
  PARTIES.some((party) => details?.[party] && typeof details[party] === "object");

export const marriageFilePaths = (details) =>
  PARTIES.flatMap((party) => {
    const person = details?.[party] || {};
    return [person.photo, ...(person.documents || [])]
      .filter(Boolean)
      .map((file) => file.path);
  });
