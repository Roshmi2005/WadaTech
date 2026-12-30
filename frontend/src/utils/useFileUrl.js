import { useEffect, useState } from "react";
import { getApplicationFile } from "../api/services";

const MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

export const mimeOf = (file) =>
  file.mimeType || file.type || MIME[file.path?.split(".").pop().toLowerCase()] || "";

export const isImage = (file) => mimeOf(file).startsWith("image/");

/** Object URL for a local File or a private stored attachment. */
const useFileUrl = (file, applicationId, enabled = true) => {
  const [state, setState] = useState({ url: "", failed: false });

  useEffect(() => {
    if (!file || !enabled) return undefined;
    let url = "";
    let cancelled = false;
    setState({ url: "", failed: false });

    const load = async () => {
      try {
        const blob = file instanceof Blob ? file : await getApplicationFile(applicationId, file.path);
        if (cancelled) return;
        // Only render known-safe types inline.
        const type = Object.values(MIME).includes(mimeOf(file)) ? mimeOf(file) : "application/octet-stream";
        url = URL.createObjectURL(new Blob([blob], { type }));
        setState({ url, failed: false });
      } catch {
        if (!cancelled) setState({ url: "", failed: true });
      }
    };
    load();

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, applicationId, enabled]);

  return state;
};

export const downloadFile = async (file, applicationId) => {
  const blob = file instanceof Blob ? file : await getApplicationFile(applicationId, file.path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name || file.path.split("/").pop();
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default useFileUrl;
