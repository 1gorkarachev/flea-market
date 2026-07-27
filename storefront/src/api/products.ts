import { apiClient } from './client';
import type { PaginatedResponse, Product, ProductGender, ProductSort } from '../types';

export interface ProductQuery {
  category?: string;
  brand?: string;
  gender?: ProductGender[];
  sort?: ProductSort;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

function cleanQuery(query: ProductQuery) {
  const params: Record<string, string | number> = {};
  if (query.category) params.category = query.category;
  if (query.brand) params.brand = query.brand;
  if (query.gender && query.gender.length > 0) params.gender = query.gender.join(',');
  if (query.sort) params.sort = query.sort;
  if (query.search) params.search = query.search;
  if (query.minPrice !== undefined) params.minPrice = query.minPrice;
  if (query.maxPrice !== undefined) params.maxPrice = query.maxPrice;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  return params;
}

export function fetchProducts(query: ProductQuery) {
  return apiClient
    .get<PaginatedResponse<Product>>('/products', { params: cleanQuery(query) })
    .then((r) => r.data);
}

export function fetchProduct(id: string) {
  return apiClient.get<Product>(`/products/${id}`).then((r) => r.data);
}

export function fetchRecommendedProducts(limit = 10) {
  return apiClient
    .get<Product[]>('/products/recommended', { params: { limit } })
    .then((r) => r.data);
}
