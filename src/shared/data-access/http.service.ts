import axios from 'axios';
import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../constants/api.constants';
import { getAccessToken, saveAccessToken, removeAccessToken } from '../utils/token.utils';
import { useAuthStore } from '../store/auth.store';
import type { RefreshResponse } from '../models/user.model';

// ============================================================
// Response envelope - backend bọc mọi response 2xx qua TransformInterceptor
// (src/common/interceptors/transform.interceptor.ts ở unipark-plus-core) thành
// { success, code, message, data, pagination }. Lỗi (4xx/5xx) KHÔNG bị bọc, vẫn giữ nguyên
// hình dạng cũ ({ statusCode, message, error }) nên không cần đụng tới xử lý lỗi.
// ============================================================
interface ApiEnvelope<T> {
  success: boolean;
  code: number;
  message: string;
  data: T;
  pagination?: {
    totalItems: number;
    currentPage: number;
    pageSize: number;
  } | null;
}

// ============================================================
// Queue System cho concurrent 401 requests
// ============================================================
interface QueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

let isRefreshing = false;
let failedQueue: QueueItem[] = [];

function processQueue(error: unknown, token: string | null = null): void {
  failedQueue.forEach((item) => {
    if (error) {
      item.reject(error);
    } else {
      item.resolve(token!);
    }
  });
  failedQueue = [];
}

// ============================================================
// Axios Instance
// ============================================================
export const httpClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Gửi cookie refresh_token tự động
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================================
// Request Interceptor - đính JWT vào header
// ============================================================
httpClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================================
// Response Interceptor - auto-refresh khi 401
// ============================================================
httpClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data as Partial<ApiEnvelope<unknown>>;
    if (
      body !== null &&
      typeof body === 'object' &&
      'success' in body &&
      typeof body.code === 'number'
    ) {
      if (body.pagination) {
        // Trả về dạng { items, meta } hoặc mix properties tuỳ theo Frontend của bạn
        // Hiện tại Frontend web thường dùng `{ items, total, page, limit }` nếu không có meta
        const dataObj = Array.isArray(body.data) ? { items: body.data } : (body.data as object);
        response.data = {
          ...dataObj,
          total: body.pagination.totalItems,
          page: body.pagination.currentPage,
          limit: body.pagination.pageSize,
        };
      } else {
        response.data = body.data;
      }
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    const is401 = error.response?.status === 401;
    const isRefreshEndpoint = originalRequest.url?.includes(
      API_ENDPOINTS.auth.refresh
    );
    const isLoginEndpoint = originalRequest.url?.includes(
      API_ENDPOINTS.auth.login
    );

    // Bỏ qua nếu: không phải 401, đã retry, hoặc chính là refresh/login endpoint
    if (!is401 || originalRequest._retry || isRefreshEndpoint || isLoginEndpoint) {
      return Promise.reject(error);
    }

    // Nếu đang refresh, đưa request vào queue
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          if (originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
          }
          return httpClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    // Bắt đầu refresh
    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Cookie refresh_token được gửi tự động nhờ withCredentials: true
      const { data } = await httpClient.post<RefreshResponse>(
        API_ENDPOINTS.auth.refresh
      );

      const newAccessToken = data.accessToken;
      saveAccessToken(newAccessToken);

      // Cập nhật store
      useAuthStore.getState().setAccessToken(newAccessToken);

      // Cập nhật header của request gốc
      if (originalRequest.headers) {
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
      }

      processQueue(null, newAccessToken);
      return httpClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // Refresh thất bại → clear auth + redirect về login
      removeAccessToken();
      useAuthStore.getState().clearAuth();

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ============================================================
// Typed request helpers
// ============================================================
export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    httpClient.get<T>(url, config).then((r) => r.data),

  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    httpClient.post<T>(url, data, config).then((r) => r.data),

  put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    httpClient.put<T>(url, data, config).then((r) => r.data),

  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    httpClient.patch<T>(url, data, config).then((r) => r.data),

  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    httpClient.delete<T>(url, config).then((r) => r.data),
};
