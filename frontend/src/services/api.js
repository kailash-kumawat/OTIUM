import axios from "axios";

export const api = axios.create({
  baseURL: (import.meta.env?.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, ""),
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (!data || typeof data !== "object" || typeof data.success !== "boolean" ||
        typeof data.message !== "string") {
      throw new Error("OTIUM returned an unexpected response. Please try again.");
    }
    if (!data.success) {
      throw new Error(data.message || "We couldn’t complete that request. Please try again.");
    }
    return data;
  },
  (error) => {
    const response = error.response;
    if (!response && axios.isAxiosError(error) && error.request) {
      return Promise.reject(new Error("OTIUM could not be reached. Please try again in a moment."));
    }
    const message = response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return Promise.reject(new Error(message));
    }
    if (response?.status === 401) {
      return Promise.reject(new Error("Please sign in again to continue."));
    }
    if (response?.status >= 500) {
      return Promise.reject(new Error("OTIUM is having trouble responding. Please try again later."));
    }
    return Promise.reject(new Error("We couldn’t complete that request. Please try again."));
  },
);
