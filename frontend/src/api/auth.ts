import { apiClient } from './client';
import type { AuthSession, UserProfile } from '../types/api';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function registerUser(payload: RegisterPayload): Promise<{ user: UserProfile }> {
  const res = await apiClient.post<{ user: UserProfile }>('/auth/register', payload);
  return res.data;
}

export async function loginUser(payload: LoginPayload): Promise<AuthSession> {
  const res = await apiClient.post<AuthSession>('/auth/login', payload);
  return res.data;
}

export async function fetchMe(): Promise<{ user: UserProfile }> {
  const res = await apiClient.get<{ user: UserProfile }>('/auth/me');
  return res.data;
}

export async function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const res = await apiClient.patch<{ message: string }>('/auth/password', payload);
  return res.data;
}
