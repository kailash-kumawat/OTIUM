import axios from "axios";

export class ApiClientError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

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
      throw new ApiClientError("OTIUM returned an unexpected response. Please try again.");
    }
    if (!data.success) {
      throw new ApiClientError(data.message || "We couldn’t complete that request. Please try again.", data.statusCode);
    }
    return data;
  },
  (error) => {
    const response = error.response;
    if (!response && axios.isAxiosError(error) && error.request) {
      return Promise.reject(new ApiClientError("OTIUM could not be reached. Please try again in a moment."));
    }
    const message = response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return Promise.reject(new ApiClientError(message, response.status));
    }
    if (response?.status === 401) {
      return Promise.reject(new ApiClientError("Please sign in again to continue.", 401));
    }
    if (response?.status >= 500) {
      return Promise.reject(new ApiClientError("OTIUM is having trouble responding. Please try again later.", response.status));
    }
    return Promise.reject(new ApiClientError("We couldn’t complete that request. Please try again.", response?.status));
  },
);
