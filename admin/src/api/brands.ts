import { apiClient } from './client';
import type { Brand } from '../types';

export function fetchBrands() {
  return apiClient.get<Brand[]>('/admin/brands').then((r) => r.data);
}

export function createBrand(name: string) {
  return apiClient.post<Brand>('/admin/brands', { name }).then((r) => r.data);
}

export function updateBrand(id: string, name: string) {
  return apiClient.patch<Brand>(`/admin/brands/${id}`, { name }).then((r) => r.data);
}

export function deleteBrand(id: string) {
  return apiClient.delete(`/admin/brands/${id}`);
}
