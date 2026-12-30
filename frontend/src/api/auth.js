import api from "./axios";
import { saveAuth, clearAuth, getToken } from "../utils/authStorage";

const storeSession = (data) => {
  const { token, user } = data;
  saveAuth(token, user);
  return { token, user };
};

export const registerCitizen = async ({ name, email, password }) => {
  const { data } = await api.post("/api/auth/register", {
    name,
    email,
    password,
  });
  return storeSession(data.data);
};

export const loginCitizen = async ({ email, password }) => {
  const { data } = await api.post("/api/auth/login", { email, password });
  return storeSession(data.data);
};

/** Staff UI uses employee login first, then admin if role mismatch. */
export const loginStaff = async ({ email, password }) => {
  try {
    const { data } = await api.post("/api/auth/employee/login", {
      email,
      password,
    });
    return storeSession(data.data);
  } catch (error) {
    if (error.response?.status === 403) {
      const { data } = await api.post("/api/auth/admin/login", {
        email,
        password,
      });
      return storeSession(data.data);
    }
    throw error;
  }
};

export const logout = async () => {
  try {
    if (getToken()) {
      await api.post("/api/auth/logout");
    }
  } catch {
    // Still clear local session if the API call fails
  } finally {
    clearAuth();
  }
};

export const getApiErrorMessage = (error, fallback = "Something went wrong") => {
  if (error.response?.status === 429) {
    return "Too many attempts. Please try again in 15 minutes.";
  }
  const res = error.response?.data;
  if (!res) return fallback;
  if (res.errors?.length) {
    return res.errors.map((e) => e.message).join(". ");
  }
  return res.message || fallback;
};
