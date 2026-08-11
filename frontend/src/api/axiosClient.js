import axios from "axios";

// Shared instance only — base URL + cookie auth. Each page makes its own
// axiosClient.get/post/... calls; there is no centralized per-resource API layer.
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  withCredentials: true,
});

export default axiosClient;
