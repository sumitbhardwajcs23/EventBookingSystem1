import axios, { AxiosError } from 'axios';
import type { ApiErrorBody } from '../types/api';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthAttempt && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    return Promise.reject(error);
  },
);

const FRIENDLY_MESSAGES: Record<string, string> = {
  INSUFFICIENT_SEATS: 'Someone just booked the last seats. Try fewer tickets.',
  EVENT_STARTED: 'This event has already started.',
  ALREADY_CANCELLED: 'This booking has already been cancelled.',
  NOT_BOOKING_OWNER: 'You can only cancel your own bookings.',
  EVENT_CODE_EXISTS: 'An event with this code already exists.',
  EMAIL_EXISTS: 'An account with this email already exists.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  SEATS_BELOW_SOLD: 'Total seats cannot be lower than tickets already sold.',
  RATE_LIMITED: 'Too many attempts. Please wait a minute and try again.',
};

export function getApiErrorCode(err: unknown): string | null {
  if (axios.isAxiosError<ApiErrorBody>(err)) {
    return err.response?.data?.error?.code ?? null;
  }
  return null;
}

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError<ApiErrorBody>(err)) {
    const apiErr = err.response?.data?.error;
    if (apiErr?.code && FRIENDLY_MESSAGES[apiErr.code]) {
      return FRIENDLY_MESSAGES[apiErr.code]!;
    }
    if (apiErr?.message) {
      return apiErr.message;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
