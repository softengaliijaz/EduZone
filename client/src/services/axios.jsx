import axios from "axios";
import { BASE_URL } from "../utils/constants";

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (resolve, reject) => {
  refreshSubscribers.push({ resolve, reject });
};

const onTokenRefreshed = (token) => {
  refreshSubscribers.forEach(({ resolve }) => resolve(token));
  refreshSubscribers = [];
};

const onTokenRefreshFailed = (error) => {
  refreshSubscribers.forEach(({ reject }) => reject(error));
  refreshSubscribers = [];
};

axiosInstance.interceptors.request.use((config) => {
  if (
    ["post", "put", "patch", "delete"].includes(
      String(config.method).toLowerCase(),
    )
  ) {
    const csrfCookie = document.cookie
      .split("; ")
      .find((item) => item.startsWith("csrf_token="))
      ?.split("=")[1];
    if (csrfCookie)
      config.headers["X-CSRF-Token"] = decodeURIComponent(csrfCookie);
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const statusCode = error.response?.status;
    const errorCode = error.response?.data?.code;

    const isAuthEndpoint =
      originalRequest?.url?.includes("/api/auth/login") ||
      originalRequest?.url?.includes("/api/auth/register") ||
      originalRequest?.url?.includes("/api/auth/refresh");

    if (
      statusCode === 401 &&
      !originalRequest?._retry &&
      !isAuthEndpoint &&
      errorCode === "TOKEN_EXPIRED"
    ) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(
            (newToken) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              resolve(axiosInstance(originalRequest));
            },
            (refreshError) => reject(refreshError),
          );
        });
      }

      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${BASE_URL}/api/auth/refresh`,
          {},
          { withCredentials: true },
        );

        const newToken =
          refreshResponse?.data?.data?.accessToken ||
          refreshResponse?.data?.accessToken ||
          null;

        if (!newToken) {
          throw new Error("Refresh response did not include an access token.");
        }

        onTokenRefreshed(newToken);

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        onTokenRefreshFailed(refreshError);
        localStorage.removeItem("user");
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
