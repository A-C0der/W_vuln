import axios from "axios";


const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});


let isRefreshing = false;
let refreshSubscribers = [];


const subscribeTokenRefresh = (callback) => {
  refreshSubscribers.push(callback);
};


const onRefreshed = (newAccessToken) => {
  refreshSubscribers.forEach((callback) => {
    callback(newAccessToken);
  });

  refreshSubscribers = [];
};


const clearAuthentication = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};


api.interceptors.request.use(
  (config) => {

    const accessToken =
      localStorage.getItem("access_token");

    if (accessToken) {
      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);


api.interceptors.response.use(
  (response) => {
    return response;
  },

  async (error) => {

    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry
    ) {
      return Promise.reject(error);
    }

    const refreshToken =
      localStorage.getItem("refresh_token");

    if (!refreshToken) {

      clearAuthentication();

      window.location.href = "/login";

      return Promise.reject(error);
    }


    if (isRefreshing) {

      return new Promise((resolve, reject) => {

        subscribeTokenRefresh(
          (newAccessToken) => {

            if (!newAccessToken) {
              reject(error);
              return;
            }

            originalRequest.headers.Authorization =
              `Bearer ${newAccessToken}`;

            resolve(
              api(originalRequest)
            );
          }
        );

      });
    }


    originalRequest._retry = true;
    isRefreshing = true;


    try {

      const response = await axios.post(
        "http://127.0.0.1:8000/api/token/refresh/",
        {
          refresh: refreshToken,
        }
      );


      const newAccessToken =
        response.data.access;


      if (!newAccessToken) {
        throw new Error(
          "Access token was not returned."
        );
      }


      localStorage.setItem(
        "access_token",
        newAccessToken
      );


      onRefreshed(newAccessToken);


      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;


      return api(originalRequest);

    } catch (refreshError) {

      clearAuthentication();

      window.location.href = "/login";

      return Promise.reject(
        refreshError
      );

    } finally {

      isRefreshing = false;
    }
  }
);


export default api;