import { useRef, useState } from "react";
import { DocumentList, PhotoView } from "./FileViews";
import {
  DOCUMENT_TYPES,
  MARRIAGE,
  MAX_DOCUMENTS,
  PARTIES,
  PARTY_FIELDS,
  PHOTO_TYPES,
  fileError,
  validateMarriage,
} from "../../data/applicationForms";
import { submitApplicationWithFiles, updateApplicationWithFiles } from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";

const initialParty = (saved = {}) => ({
  fullName: saved.fullName || "",
  citizenNo: saved.citizenNo || "",
  phone: saved.phone || "",
  email: saved.email || "",
  photo: saved.photo || null,
  documents: saved.documents || [],
});

const toFormData = (form) => {
  const body = new FormData();
  const details = { details: form.details };
  PARTIES.forEach(({ key }) => {
    const party = form[key];
    details[key] = Object.fromEntries(PARTY_FIELDS.map((f) => [f.name, party[f.name].trim()]));
    details[key].documents = party.documents.filter((d) => d.path).map((d) => d.path);
    if (party.photo instanceof File) body.append(`${key}Photo`, party.photo);
    party.documents
      .filter((d) => d instanceof File)
      .forEach((d) => body.append(`${key}Documents`, d));
  });
  body.append("applicationType", MARRIAGE);
  body.append("details", JSON.stringify(details));
  return body;
};

const PartySection = ({ party, label, value, errors, applicationId, onChange, onError }) => {
  const photoInput = useRef(null);
  const docInput = useRef(null);
  const err = (field) => errors[`${party}.${field}`];

  const pickPhoto = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const problem = fileError(file, PHOTO_TYPES);
    onError(`${party}.photo`, problem);
    if (!problem) onChange({ photo: file });
  };

  const pickDocs = (e) => {
    const picked = [...e.target.files];
    e.target.value = "";
    const accepted = [];
    let problem = "";
    picked.forEach((file) => {
      const issue = fileError(file, DOCUMENT_TYPES);
      if (issue) problem = issue;
      else if (value.documents.length + accepted.length >= MAX_DOCUMENTS)
        problem = `You can attach up to ${MAX_DOCUMENTS} documents.`;
      else accepted.push(file);
    });
    onError(`${party}.documents`, problem);
    if (accepted.length) onChange({ documents: [...value.documents, ...accepted] });
  };

  return (
    <fieldset className="party-card">
      <legend>{label}</legend>

      <div className="photo-upload">
        <PhotoView file={value.photo} applicationId={applicationId} alt={`${label} photo preview`} />
        <div>
          <span className="field-label">Photo *</span>
          <input
            ref={photoInput}
            id={`${party}-photo`}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            onChange={pickPhoto}
            hidden
          />
          <button type="button" className="btn-secondary" onClick={() => photoInput.current.click()}>
            {value.photo ? "Replace photo" : "Upload photo"}
          </button>
          <small className="muted">JPEG, PNG or WebP, up to 5 MB</small>
          {err("photo") && <p className="field-error">{err("photo")}</p>}
        </div>
      </div>

      {PARTY_FIELDS.map((field) => (
        <div className="service-field" key={field.name}>
          <label htmlFor={`${party}-${field.name}`}>{field.label} *</label>
          <input
            id={`${party}-${field.name}`}
            type={field.type}
            placeholder={field.name === "fullName" && party === "female" ? "e.g. Sita Thapa" : field.placeholder}
            value={value[field.name]}
            aria-invalid={Boolean(err(field.name))}
            onChange={(e) => onChange({ [field.name]: e.target.value })}
          />
          {err(field.name) && <p className="field-error">{err(field.name)}</p>}
        </div>
      ))}

      <div className="service-field">
        <span className="field-label">Additional documents (optional)</span>
        <input
          ref={docInput}
          id={`${party}-documents`}
          type="file"
          multiple
          accept={DOCUMENT_TYPES.join(",")}
          onChange={pickDocs}
          hidden
        />
        <button
          type="button"
          className="btn-secondary"
          disabled={value.documents.length >= MAX_DOCUMENTS}
          onClick={() => docInput.current.click()}
        >
          Add documents
        </button>
        <small className="muted">PDF or images, up to {MAX_DOCUMENTS} files of 5 MB each</small>
        {err("documents") && <p className="field-error">{err("documents")}</p>}
        {value.documents.length > 0 && (
          <DocumentList
            files={value.documents}
            applicationId={applicationId}
            onRemove={(index) => {
              onError(`${party}.documents`, "");
              onChange({ documents: value.documents.filter((_, i) => i !== index) });
            }}
          />
        )}
      </div>
    </fieldset>
  );
};

const MarriageForm = ({ application, onSaved, onCancel }) => {
  const saved = application?.details || {};
  const [form, setForm] = useState(() => ({
    male: initialParty(saved.male),
    female: initialParty(saved.female),
    details: saved.details || "",
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const setError = (key, message) => setErrors((prev) => ({ ...prev, [key]: message }));

  const updateParty = (party, patch) => {
    setForm((prev) => ({ ...prev, [party]: { ...prev[party], ...patch } }));
    Object.keys(patch).forEach((field) => field !== "documents" && setError(`${party}.${field}`, ""));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateMarriage(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setFormError("");
    setSaving(true);
    try {
      const body = toFormData(form);
      const result = application
        ? await updateApplicationWithFiles(application._id, body)
        : await submitApplicationWithFiles(body);
      onSaved(result);
    } catch (err) {
      const serverErrors = {};
      (err.response?.data?.errors || []).forEach(({ field = "", message }) => {
        const key = field
          .replace(/^details\./, "")
          .replace(/^(male|female)(Photo|Documents)$/, (_, p, f) => `${p}.${f.toLowerCase()}`);
        serverErrors[key] = message;
      });
      setErrors(serverErrors);
      setFormError(getApiErrorMessage(err, "Could not save application."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="service-form" noValidate>
      <div className="party-grid">
        {PARTIES.map(({ key, label }) => (
          <PartySection
            key={key}
            party={key}
            label={label}
            value={form[key]}
            errors={errors}
            applicationId={application?._id}
            onChange={(patch) => updateParty(key, patch)}
            onError={setError}
          />
        ))}
      </div>

      <div className="service-field">
        <label htmlFor="marriage-details">Additional Details</label>
        <textarea
          id="marriage-details"
          rows={3}
          maxLength={2000}
          value={form.details}
          onChange={(e) => setForm({ ...form, details: e.target.value })}
        />
      </div>

      {formError && <p className="service-error" role="alert">{formError}</p>}

      <button type="submit" className="service-submit-btn" disabled={saving}>
        {saving ? "Saving..." : application ? "Save Changes" : "Submit Application"}
      </button>
      {onCancel && (
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
};

export default MarriageForm;
