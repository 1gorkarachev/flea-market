import { apiClient } from './client';
import type { Permission, Role } from '../types';

export interface RoleInput {
  name: string;
  permissions: Permission[];
}

export function fetchRoles() {
  return apiClient.get<Role[]>('/admin/roles').then((r) => r.data);
}

export function createRole(input: RoleInput) {
  return apiClient.post<Role>('/admin/roles', input).then((r) => r.data);
}

export function updateRole(id: string, input: Partial<RoleInput>) {
  return apiClient.patch<Role>(`/admin/roles/${id}`, input).then((r) => r.data);
}

export function deleteRole(id: string) {
  return apiClient.delete(`/admin/roles/${id}`);
}
