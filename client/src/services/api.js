import axios from "axios";

export const TOKEN_KEY = "support_crm_token";
export const LOGOUT_EVENT = "support-crm:logout";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Send the login token with every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// An expired or rejected token sends the user back to the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }

    return Promise.reject(error);
  }
);

export default api;
