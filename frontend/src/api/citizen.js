import api from "./axios";

export const getProfile = async () => {
  const { data } = await api.get("/api/citizen/profile");
  return data.data.user;
};
