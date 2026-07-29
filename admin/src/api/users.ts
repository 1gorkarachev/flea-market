import { apiClient } from './client';
import type { User } from '../types';

export interface UserInput {
  email: string;
  password?: string;
  roleId: string;
}

export function fetchUsers() {
  return apiClient.get<User[]>('/admin/users').then((r) => r.data);
}

export function createUser(input: Required<UserInput>) {
  return apiClient.post<User>('/admin/users', input).then((r) => r.data);
}

export function updateUser(id: string, input: Partial<UserInput>) {
  return apiClient.patch<User>(`/admin/users/${id}`, input).then((r) => r.data);
}

export function deleteUser(id: string) {
  return apiClient.delete(`/admin/users/${id}`);
}
