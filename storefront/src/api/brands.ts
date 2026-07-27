import { apiClient } from './client';
import type { Brand } from '../types';

export function fetchBrands() {
  return apiClient.get<Brand[]>('/brands').then((r) => r.data);
}
