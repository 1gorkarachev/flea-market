import { apiClient } from './client';
import type { Category } from '../types';

export function fetchCategories() {
  return apiClient.get<Category[]>('/admin/categories').then((r) => r.data);
}

export function createCategory(name: string, parent: string | null) {
  return apiClient.post<Category>('/admin/categories', { name, parent }).then((r) => r.data);
}

export function updateCategory(id: string, name: string, parent: string | null) {
  return apiClient
    .patch<Category>(`/admin/categories/${id}`, { name, parent })
    .then((r) => r.data);
}

export function deleteCategory(id: string) {
  return apiClient.delete(`/admin/categories/${id}`);
}
