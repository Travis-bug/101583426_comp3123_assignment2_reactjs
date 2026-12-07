import axios from 'axios';

const rawBaseUrl = import.meta.env.VITE_API_URL;
export const API_BASE_URL =
  rawBaseUrl === undefined ? 'http://localhost:5050' : rawBaseUrl.replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'comp3123_auth_token';
export const USER_STORAGE_KEY = 'comp3123_auth_user';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getAssetUrl(relativePath) {
  if (!relativePath) return null;
  if (/^https?:\/\//i.test(relativePath)) return relativePath;
  return `${API_BASE_URL}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`;
}

export class ApiClientError extends Error {
  constructor({ message, status, fieldErrors = {}, retryAfter = null }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.retryAfter = retryAfter;
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/api/v1/user/login') ||
      requestUrl.includes('/api/v1/user/signup');

    if (status === 401 && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const fieldErrors = {};
    if (Array.isArray(data?.errors)) {
      for (const item of data.errors) {
        if (item.field && !fieldErrors[item.field]) {
          fieldErrors[item.field] = item.message;
        }
      }
    }

    const retryAfterHeader = error.response?.headers?.['retry-after'];
    const retryAfter =
      data?.retryAfter ??
      (retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : null);

    let message = data?.message;
    if (!message) {
      if (status === 429) {
        message = 'Rate limit exceeded. Please wait before retrying.';
      } else if (status === 0) {
        message = 'Unable to reach the server. Please verify the backend is running.';
      } else {
        message = 'An unexpected error occurred.';
      }
    }

    return Promise.reject(
      new ApiClientError({
        message,
        status,
        fieldErrors,
        retryAfter,
      })
    );
  }
);
