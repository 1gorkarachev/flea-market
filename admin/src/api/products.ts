import { apiClient } from './client';
import type { PaginatedResponse, Product, ProductGender } from '../types';

export interface ProductQuery {
  category?: string;
  brand?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export type ProductInput = {
  name: string;
  description?: string;
  category: string;
  gender: ProductGender;
  brand?: string | null;
  color?: string;
  price: number;
  discountPercent: number;
  images: string[];
  variants: { size: string; stock: number }[];
  isActive: boolean;
  isRecommended: boolean;
};

function cleanQuery(query: ProductQuery) {
  const params: Record<string, string | number> = {};
  if (query.category) params.category = query.category;
  if (query.brand) params.brand = query.brand;
  if (query.search) params.search = query.search;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  return params;
}

export function fetchAdminProducts(query: ProductQuery) {
  return apiClient
    .get<PaginatedResponse<Product>>('/admin/products', { params: cleanQuery(query) })
    .then((r) => r.data);
}

export function fetchAdminProduct(id: string) {
  return apiClient.get<Product>(`/admin/products/${id}`).then((r) => r.data);
}

export function createProduct(input: ProductInput) {
  return apiClient.post<Product>('/admin/products', input).then((r) => r.data);
}

export function updateProduct(id: string, input: Partial<ProductInput>) {
  return apiClient.patch<Product>(`/admin/products/${id}`, input).then((r) => r.data);
}

export function deleteProduct(id: string) {
  return apiClient.delete(`/admin/products/${id}`);
}
