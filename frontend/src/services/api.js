import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT access token to API requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log("API REQUEST:", {
      url: config.url,
      method: config.method,
      hasToken: !!token,
    });

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle API errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error("API ERROR:", {
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
    });

    // Do NOT logout here.
    // 401/403 can also be caused by API permission/auth problems.
    return Promise.reject(error);
  }
);

export default api;