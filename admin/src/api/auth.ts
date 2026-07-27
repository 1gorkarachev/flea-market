import { apiClient } from './client';
import type { CurrentUser } from '../types';

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

export function login(email: string, password: string) {
  return apiClient.post<LoginResponse>('/auth/login', { email, password }).then((r) => r.data);
}

export function fetchMe() {
  return apiClient.get<CurrentUser>('/auth/me').then((r) => r.data);
}
