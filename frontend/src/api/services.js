import api from "./axios";

export const getMyApplications = async (applicationType) => {
  const params = applicationType ? { applicationType } : {};
  const { data } = await api.get("/api/services/my-applications", { params });
  return data.data.applications;
};

export const submitApplication = async ({ applicationType, details, homeNumber }) => {
  const { data } = await api.post("/api/services/applications", {
    applicationType,
    details,
    homeNumber,
  });
  return data.data.application;
};

export const updateApplication = async (id, payload) => {
  const { data } = await api.put(`/api/services/applications/${id}`, payload);
  return data.data.application;
};

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const submitApplicationWithFiles = async (formData) => {
  const { data } = await api.post("/api/services/applications", formData, multipart);
  return data.data.application;
};

export const updateApplicationWithFiles = async (id, formData) => {
  const { data } = await api.put(`/api/services/applications/${id}`, formData, multipart);
  return data.data.application;
};

export const getApplication = async (id) => {
  const { data } = await api.get(`/api/services/applications/${id}`);
  return data.data.application;
};

export const getStaffApplication = async (id) => {
  const { data } = await api.get(`/api/services/staff/applications/${id}`);
  return data.data.application;
};

export const getUsers = async () => {
  const { data } = await api.get("/api/services/staff/users");
  return data.data.users;
};

/** Attachments are private, so they are fetched with the auth header. */
export const getApplicationFile = async (id, path) => {
  const name = encodeURIComponent(path.split("/").pop());
  const { data } = await api.get(`/api/services/applications/${id}/files/${name}`, {
    responseType: "blob",
  });
  return data;
};

export const payApplication = async (id, payload) => {
  const { data } = await api.post(`/api/services/applications/${id}/pay`, payload);
  return data;
};

export const getStaffApplications = async (filters = {}) => {
  const params = typeof filters === "string" ? { paymentStatus: filters } : filters;
  const { data } = await api.get("/api/services/staff/applications", { params });
  return data.data.applications;
};

export const updateStaffApplicationStatus = async (id, status, remarks = "") => {
  const { data } = await api.put(`/api/services/staff/applications/${id}/status`, {
    status,
    remarks,
  });
  return data.data.application;
};

export const confirmCashPayment = async (id) => {
  const { data } = await api.put(
    `/api/services/staff/applications/${id}/confirm-payment`
  );
  return data.data.application;
};
