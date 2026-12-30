import api from "./axios";

export const getMyApplications = async (applicationType) => {
  const params = applicationType ? { applicationType } : {};
  const { data } = await api.get("/api/services/my-applications", { params });
  return data.data.applications;
};

export const submitApplication = async ({ applicationType, details }) => {
  const { data } = await api.post("/api/services/applications", {
    applicationType,
    details,
  });
  return data.data.application;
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
