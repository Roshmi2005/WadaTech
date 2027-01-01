import { useState } from "react";
import { DocumentList, PhotoView } from "./FileViews";
import {
  CITIZENSHIP,
  CITIZENSHIP_FILES,
  HOME_TAX,
  fieldsFor,
  fileError,
  homeNumberError,
} from "../../data/applicationForms";
import {
  submitApplication,
  submitApplicationWithFiles,
  updateApplication,
  updateApplicationWithFiles,
} from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";

/** Create or edit form for every service except marriage certificates. */
const ServiceForm = ({ service, application, onSaved, onCancel }) => {
  const type = service.applicationType;
  const fields = fieldsFor(type);
  const uploads = type === CITIZENSHIP ? CITIZENSHIP_FILES : [];
  const isHomeTax = type === HOME_TAX;

  const [formData, setFormData] = useState(() => ({
    details: application?.details?.details || "",
    ...Object.fromEntries(
      fields.map(({ name }) => [
        name,
        (name === "homeNumber" ? application?.homeNumber : application?.details?.[name]) || "",
      ])
    ),
  }));
  const [files, setFiles] = useState(() =>
    Object.fromEntries(uploads.map(({ name }) => [name, application?.[name] || null]))
  );
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setFieldError = (name, message) => setErrors((prev) => ({ ...prev, [name]: message }));

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldError(e.target.name, "");
  };

  const pickFile = (upload, e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const problem = fileError(file, upload.types);
    setFieldError(upload.name, problem);
    if (!problem) setFiles((prev) => ({ ...prev, [upload.name]: file }));
  };

  const save = () => {
    const { homeNumber, ...values } = formData;
    // Keep any extra keys stored on older records.
    const details = { ...application?.details, ...values };

    if (uploads.length) {
      const body = new FormData();
      body.append("applicationType", type);
      body.append("details", JSON.stringify(details));
      uploads.forEach(({ name }) => files[name] instanceof File && body.append(name, files[name]));
      return application
        ? updateApplicationWithFiles(application._id, body)
        : submitApplicationWithFiles(body);
    }
    const payload = { applicationType: type, details };
    if (isHomeTax) payload.homeNumber = homeNumber.trim();
    return application ? updateApplication(application._id, payload) : submitApplication(payload);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const found = {};
    if (isHomeTax && homeNumberError(formData.homeNumber))
      found.homeNumber = homeNumberError(formData.homeNumber);
    uploads.forEach(({ name, label }) => {
      if (!files[name]) found[name] = `${label} is required`;
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      onSaved(await save());
    } catch (err) {
      setErrors(Object.fromEntries((err.response?.data?.errors || []).map((x) => [x.field, x.message])));
      setError(getApiErrorMessage(err, "Could not save application."));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="service-form">
      {fields.map((field) => (
        <div className="service-field" key={field.name}>
          <label htmlFor={field.name}>{field.label}</label>
          <input
            id={field.name}
            name={field.name}
            type={field.type}
            placeholder={field.placeholder}
            value={formData[field.name]}
            onChange={handleChange}
            required={!field.optional}
            aria-invalid={Boolean(errors[field.name])}
          />
          {errors[field.name] && <p className="field-error">{errors[field.name]}</p>}
        </div>
      ))}

      {uploads.map((upload) => {
        const file = files[upload.name];
        return (
          <div className="service-field" key={upload.name}>
            <label htmlFor={upload.name}>{upload.label} *</label>
            <input
              id={upload.name}
              type="file"
              accept={upload.types.join(",")}
              aria-invalid={Boolean(errors[upload.name])}
              onChange={(e) => pickFile(upload, e)}
            />
            <small className="muted">{upload.hint}</small>
            {errors[upload.name] && <p className="field-error">{errors[upload.name]}</p>}
            {file && upload.name === "photo" && (
              <PhotoView file={file} applicationId={application?._id} alt="Applicant photo preview" />
            )}
            {file && (
              <DocumentList
                files={[file]}
                applicationId={application?._id}
                onRemove={() => setFiles((prev) => ({ ...prev, [upload.name]: null }))}
              />
            )}
          </div>
        );
      })}

      <div className="service-field">
        <label htmlFor="details">Additional Details</label>
        <textarea
          id="details"
          name="details"
          rows={4}
          placeholder={`Anything specific about your ${service.title.toLowerCase()} request`}
          value={formData.details}
          onChange={handleChange}
        />
      </div>

      {error && <p className="service-error" role="alert">{error}</p>}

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

export default ServiceForm;
