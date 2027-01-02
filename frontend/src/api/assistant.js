import api from "./axios";

export const askAssistant = async ({ question, service }) => {
  const { data } = await api.post(
    "/api/assistant/ask",
    { question, service },
    { timeout: 35000 }
  );
  return data.data;
};
