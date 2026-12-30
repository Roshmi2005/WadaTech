import api from "./axios";

export const getMyComplaints = async () => {
  const { data } = await api.get("/api/complaints");
  return data.data.complaints;
};

export const submitComplaint = async ({ title, description, category }) => {
  const { data } = await api.post("/api/complaints", {
    title,
    description,
    category,
  });
  return data.data.complaint;
};
