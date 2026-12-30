import { useEffect, useState } from "react";
import useFileUrl, { downloadFile, isImage, mimeOf } from "../../utils/useFileUrl";

const fileName = (file) => file.name || file.path.split("/").pop();

const sizeLabel = (bytes) =>
  !bytes ? "" : bytes > 1024 * 1024 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

export const PhotoView = ({ file, applicationId, alt }) => {
  const { url, failed } = useFileUrl(file, applicationId);
  return (
    <div className="photo-view">
      {!file ? (
        <span>No photo</span>
      ) : failed ? (
        <span>Photo unavailable</span>
      ) : url ? (
        <img src={url} alt={alt} />
      ) : (
        <span>Loading…</span>
      )}
    </div>
  );
};

const PreviewModal = ({ file, applicationId, onClose }) => {
  const { url, failed } = useFileUrl(file, applicationId);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="preview-backdrop no-print" onClick={onClose}>
      <div
        className="preview-modal"
        role="dialog"
        aria-modal="true"
        aria-label={fileName(file)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="preview-head">
          <strong>{fileName(file)}</strong>
          <button type="button" className="btn-secondary" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
        <div className="preview-body">
          {failed ? (
            <p>This file could not be loaded.</p>
          ) : !url ? (
            <p>Loading…</p>
          ) : isImage(file) ? (
            <img src={url} alt={fileName(file)} />
          ) : (
            <iframe src={url} title={fileName(file)} />
          )}
        </div>
      </div>
    </div>
  );
};

export const DocumentList = ({ files, applicationId, onRemove }) => {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  if (!files.length) return <p className="muted">No documents attached.</p>;

  const download = (file) => {
    setError("");
    downloadFile(file, applicationId).catch(() => setError(`Could not download ${fileName(file)}.`));
  };

  return (
    <>
      <ul className="doc-list">
        {files.map((file, index) => {
          const name = fileName(file);
          const canPreview = isImage(file) || mimeOf(file) === "application/pdf";
          return (
            <li key={file.path || `${name}-${index}`}>
              <span className="doc-kind">{isImage(file) ? "IMG" : "PDF"}</span>
              <span className="doc-name">
                {name} <small>{sizeLabel(file.size)}</small>
              </span>
              <span className="doc-actions no-print">
                {canPreview && (
                  <button type="button" onClick={() => setPreview(file)} aria-label={`Preview ${name}`}>
                    Preview
                  </button>
                )}
                {file.path && (
                  <button type="button" onClick={() => download(file)} aria-label={`Download ${name}`}>
                    Download
                  </button>
                )}
                {onRemove && (
                  <button
                    type="button"
                    className="danger"
                    onClick={() => onRemove(index)}
                    aria-label={`Remove ${name}`}
                  >
                    Remove
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {error && <p className="field-error">{error}</p>}
      {preview && (
        <PreviewModal file={preview} applicationId={applicationId} onClose={() => setPreview(null)} />
      )}
    </>
  );
};
